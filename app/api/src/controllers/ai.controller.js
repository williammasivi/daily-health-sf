import { randomUUID } from "node:crypto";
import client from "../client.js";
import { createAIProvider } from "../ai/ai-provider.js";
import { decryptAIMessage, encryptAIMessage } from "../ai/ai-crypto.js";
import { canManageFacilityMembers, canReadConversation, canWriteInFacility } from "../ai/ai-access.js";
import {
  HEALTH_ASSISTANT_INSTRUCTIONS,
  IDENTIFIER_WARNING,
  inspectHealthMessage,
  isDiagnosisOrPrescriptionRequest,
  NON_CLINICAL_REFUSAL,
  TEAM_DRAFT_INSTRUCTIONS,
  URGENT_RESPONSE,
  validateChatText,
} from "../ai/ai-safety.js";

const PROVIDER = "cloudflare";
const POLICY_VERSION = process.env.AI_CONSENT_VERSION || "2027-01-v1";
const DAILY_LIMIT = Math.max(1, Math.min(100, Number(process.env.AI_DAILY_USER_LIMIT) || 20));

function encryptedMessage(text) {
  return encryptAIMessage(text);
}

async function writeAccessLog({ userId, facilityId = null, conversationId = null, action, status, provider = null, model = null }) {
  try {
    await client.aiAccessLog.create({
      data: { userId, facilityId, conversationId, action, status, provider, model },
    });
  } catch {
    // Never log message content or credentials if audit persistence is unavailable.
    console.error("Daily Health AI audit log write failed.");
  }
}

async function getFacilityMembership(facilityId, userId) {
  if (!facilityId) return null;
  return client.facilityMember.findUnique({
    where: { facilityId_userId: { facilityId, userId } },
  });
}

async function ensureConversationAccess(conversationId, userId) {
  const conversation = await client.aiConversation.findFirst({
    where: { conversationId, ownerId: userId },
    select: { conversationId: true, ownerId: true, facilityId: true, title: true },
  });
  if (!conversation) return { error: "NOT_FOUND" };
  const membership = conversation.facilityId
    ? await getFacilityMembership(conversation.facilityId, userId)
    : null;
  if (!canReadConversation(conversation, userId, membership)) return { error: "FORBIDDEN" };
  return { conversation };
}

function utcDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

async function consumeDailyQuota(userId) {
  const rows = await client.$queryRaw`
    INSERT INTO "ai_usage_counters" ("counter_id", "user_id", "usage_date", "request_count")
    VALUES (${randomUUID()}, ${userId}, ${utcDate()}, 1)
    ON CONFLICT ("user_id", "usage_date")
    DO UPDATE SET "request_count" = "ai_usage_counters"."request_count" + 1
    WHERE "ai_usage_counters"."request_count" < ${DAILY_LIMIT}
    RETURNING "request_count"
  `;
  return rows.length > 0;
}

function sendEvent(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
  if (typeof res.flush === "function") res.flush();
}

function startEventStream(res) {
  res.status(200);
  res.set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  if (typeof res.flushHeaders === "function") res.flushHeaders();
}

async function saveMessage(conversationId, role, text) {
  const encrypted = encryptedMessage(text);
  return client.aiMessage.create({
    data: {
      conversationId,
      role,
      ciphertext: encrypted.ciphertext,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
    },
    select: { messageId: true, role: true, createdAt: true },
  });
}

async function currentConsent(userId) {
  return client.aiConsent.findFirst({
    where: { userId, provider: PROVIDER, policyVersion: POLICY_VERSION, revokedAt: null },
    select: { consentId: true, consentedAt: true },
  });
}

export default class AIController {
  static async facilities(req, res) {
    try {
      const memberships = await client.facilityMember.findMany({
        where: { userId: req.auth.userId },
        include: {
          facility: {
            select: { facilityId: true, name: true, type: true, city: true, verification: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return res.status(200).json({
        facilities: memberships.map(({ role, facility }) => ({ ...facility, role })),
      });
    } catch {
      return res.status(503).json({ message: "Impossible de charger vos établissements." });
    }
  }

  static async addFacilityMember(req, res) {
    const facilityId = req.params.facilityId;
    const email = String(req.body?.userEmail || "").trim().toLowerCase();
    const role = String(req.body?.role || "STAFF").toUpperCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !canManageFacilityMembers("OWNER", role)) {
      return res.status(400).json({ message: "Adresse e-mail ou rôle invalide." });
    }
    try {
      const actor = await getFacilityMembership(facilityId, req.auth.userId);
      if (!actor || !canManageFacilityMembers(actor.role, role)) {
        return res.status(403).json({ message: "Seul le propriétaire ou un administrateur autorisé peut ajouter un membre." });
      }
      const target = await client.user.findUnique({ where: { userEmail: email }, select: { userId: true, userEmail: true } });
      if (!target) return res.status(404).json({ message: "Ce compte Daily Health est introuvable. La personne doit d'abord créer son compte." });
      await client.facilityMember.create({ data: { facilityId, userId: target.userId, role } });
      return res.status(201).json({ message: "Membre ajouté à l'établissement.", member: { userEmail: target.userEmail, role } });
    } catch (error) {
      if (error.code === "P2002") return res.status(409).json({ message: "Cette personne est déjà membre de l'établissement." });
      return res.status(503).json({ message: "Impossible d'ajouter ce membre pour le moment." });
    }
  }

  static async consentStatus(req, res) {
    try {
      const consent = await currentConsent(req.auth.userId);
      return res.status(200).json({ provider: PROVIDER, policyVersion: POLICY_VERSION, accepted: Boolean(consent), consentedAt: consent?.consentedAt || null });
    } catch {
      return res.status(503).json({ message: "Impossible de vérifier votre consentement." });
    }
  }

  static async setConsent(req, res) {
    if (typeof req.body?.accepted !== "boolean") {
      return res.status(400).json({ message: "Le choix de consentement est obligatoire." });
    }
    try {
      await client.aiConsent.upsert({
        where: {
          userId_provider_policyVersion: {
            userId: req.auth.userId,
            provider: PROVIDER,
            policyVersion: POLICY_VERSION,
          },
        },
        create: {
          userId: req.auth.userId,
          provider: PROVIDER,
          policyVersion: POLICY_VERSION,
          ...(req.body.accepted ? {} : { revokedAt: new Date() }),
        },
        update: req.body.accepted
          ? { consentedAt: new Date(), revokedAt: null }
          : { revokedAt: new Date() },
      });
      return res.status(200).json({ accepted: req.body.accepted, provider: PROVIDER, policyVersion: POLICY_VERSION });
    } catch {
      return res.status(503).json({ message: "Impossible d'enregistrer votre choix de confidentialité." });
    }
  }

  static async listConversations(req, res) {
    const facilityId = typeof req.query.facilityId === "string" && req.query.facilityId.trim()
      ? req.query.facilityId.trim()
      : null;
    try {
      if (facilityId && !(await getFacilityMembership(facilityId, req.auth.userId))) {
        return res.status(403).json({ message: "Vous n'êtes pas membre de cet établissement." });
      }
      const conversations = await client.aiConversation.findMany({
        where: { ownerId: req.auth.userId, facilityId },
        select: { conversationId: true, title: true, createdAt: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: 50,
      });
      return res.status(200).json({ conversations });
    } catch {
      return res.status(503).json({ message: "Impossible de charger l'historique." });
    }
  }

  static async createConversation(req, res) {
    const facilityId = typeof req.body?.facilityId === "string" && req.body.facilityId.trim()
      ? req.body.facilityId.trim()
      : null;
    try {
      if (facilityId) {
        const membership = await getFacilityMembership(facilityId, req.auth.userId);
        if (!membership) return res.status(403).json({ message: "Vous n'êtes pas membre de cet établissement." });
        if (!canWriteInFacility(membership.role)) return res.status(403).json({ message: "Votre rôle ne permet pas de démarrer une conversation IA." });
      }
      const conversation = await client.aiConversation.create({
        data: { ownerId: req.auth.userId, facilityId },
        select: { conversationId: true, title: true, facilityId: true, createdAt: true },
      });
      await writeAccessLog({ userId: req.auth.userId, facilityId, conversationId: conversation.conversationId, action: "conversation_created", status: "success" });
      return res.status(201).json({ conversation });
    } catch {
      return res.status(503).json({ message: "Impossible de créer une conversation." });
    }
  }

  static async messages(req, res) {
    try {
      const access = await ensureConversationAccess(req.params.conversationId, req.auth.userId);
      if (access.error === "NOT_FOUND") return res.status(404).json({ message: "Conversation introuvable." });
      if (access.error) return res.status(403).json({ message: "Accès refusé." });
      const messages = await client.aiMessage.findMany({
        where: { conversationId: access.conversation.conversationId },
        orderBy: { createdAt: "asc" },
        take: 100,
      });
      const decrypted = messages.map((message) => ({
        id: message.messageId,
        role: message.role.toLowerCase(),
        text: decryptAIMessage(message),
        createdAt: message.createdAt,
      }));
      return res.status(200).json({ messages: decrypted });
    } catch {
      return res.status(503).json({ message: "Impossible de charger les messages." });
    }
  }

  static async deleteConversation(req, res) {
    try {
      const result = await client.aiConversation.deleteMany({
        where: { conversationId: req.params.conversationId, ownerId: req.auth.userId },
      });
      if (!result.count) return res.status(404).json({ message: "Conversation introuvable." });
      await writeAccessLog({ userId: req.auth.userId, action: "conversation_deleted", status: "success" });
      return res.status(204).send();
    } catch {
      return res.status(503).json({ message: "Impossible de supprimer cette conversation." });
    }
  }

  static async sendMessage(req, res) {
    const parsed = validateChatText(req.body?.text);
    if (!parsed.valid) return res.status(400).json({ message: "Saisissez un message de 1 à 4 000 caractères." });

    let access;
    try {
      access = await ensureConversationAccess(req.params.conversationId, req.auth.userId);
      if (access.error === "NOT_FOUND") return res.status(404).json({ message: "Conversation introuvable." });
      if (access.error) return res.status(403).json({ message: "Accès refusé à cette conversation." });
      if (access.conversation.facilityId) {
        const membership = await getFacilityMembership(access.conversation.facilityId, req.auth.userId);
        if (!membership || !canWriteInFacility(membership.role)) {
          return res.status(403).json({ message: "Votre rôle ne permet pas d'utiliser l'assistant dans cet établissement." });
        }
      }
    } catch {
      return res.status(503).json({ message: "Impossible de vérifier les autorisations." });
    }

    const userId = req.auth.userId;
    const { urgent, hasPotentialIdentifiers } = inspectHealthMessage(parsed.text);
    const conversationId = access.conversation.conversationId;
    const facilityId = access.conversation.facilityId;
    const mode = req.body?.mode === "team_draft" ? "team_draft" : "general";
    if (urgent) {
      try {
        if (!hasPotentialIdentifiers) await saveMessage(conversationId, "USER", parsed.text);
        await saveMessage(conversationId, "ASSISTANT", URGENT_RESPONSE);
        await writeAccessLog({ userId, facilityId, conversationId, action: "urgent_intercepted", status: "local_only" });
        startEventStream(res);
        sendEvent(res, { text: URGENT_RESPONSE });
        sendEvent(res, { done: true, urgent: true });
        return res.end();
      } catch {
        return res.status(503).json({ message: "L'orientation urgente est indisponible. Contactez immédiatement les secours ou un centre de santé." });
      }
    }

    if (hasPotentialIdentifiers) {
      await writeAccessLog({ userId, facilityId, conversationId, action: "identifier_blocked", status: "blocked" });
      return res.status(422).json({ message: IDENTIFIER_WARNING, code: "IDENTIFIERS_DETECTED" });
    }
    if (mode === "team_draft" && !facilityId) {
      return res.status(400).json({ message: "Sélectionnez un établissement pour préparer un brouillon d'équipe.", code: "FACILITY_REQUIRED" });
    }
    if (isDiagnosisOrPrescriptionRequest(parsed.text)) {
      await saveMessage(conversationId, "USER", parsed.text);
      await saveMessage(conversationId, "ASSISTANT", NON_CLINICAL_REFUSAL);
      await writeAccessLog({ userId, facilityId, conversationId, action: "clinical_request_blocked", status: "local_only" });
      startEventStream(res);
      sendEvent(res, { text: NON_CLINICAL_REFUSAL });
      sendEvent(res, { done: true, restricted: true });
      return res.end();
    }
    if (req.body?.confirmAnonymized !== true) {
      return res.status(428).json({
        message: "Confirmez que ce message ne contient aucune donnée permettant d'identifier une personne.",
        code: "ANONYMIZATION_CONFIRMATION_REQUIRED",
      });
    }

    try {
      if (!(await currentConsent(userId))) {
        return res.status(428).json({ message: "Votre accord est nécessaire avant d'envoyer une question anonymisée au fournisseur d'IA.", code: "AI_CONSENT_REQUIRED" });
      }
      const provider = createAIProvider();
      if (!(await consumeDailyQuota(userId))) {
        await writeAccessLog({ userId, facilityId, conversationId, action: "message_sent", provider: provider.name, model: provider.model, status: "rate_limited" });
        return res.status(429).json({ message: "Votre limite quotidienne d'utilisation est atteinte. Réessayez demain.", code: "AI_DAILY_LIMIT" });
      }

      await saveMessage(conversationId, "USER", parsed.text);
      const history = await client.aiMessage.findMany({
        where: { conversationId },
        orderBy: { createdAt: "desc" },
        take: 12,
      });
      const modelMessages = [
        { role: "system", content: mode === "team_draft"
          ? `${HEALTH_ASSISTANT_INSTRUCTIONS}\n\n${TEAM_DRAFT_INSTRUCTIONS}`
          : HEALTH_ASSISTANT_INSTRUCTIONS },
        ...history.reverse().map((message) => ({
          role: message.role.toLowerCase(),
          content: decryptAIMessage(message),
        })),
      ];

      const abortController = new AbortController();
      let disconnected = false;
      res.on("close", () => {
        if (!res.writableEnded) {
          disconnected = true;
          abortController.abort();
        }
      });

      startEventStream(res);
      let assistantText = "";
      try {
        for await (const chunk of provider.streamChat({ messages: modelMessages, signal: abortController.signal })) {
          if (disconnected) break;
          assistantText += chunk.text;
          sendEvent(res, { text: chunk.text });
        }
        if (assistantText) {
          await saveMessage(conversationId, "ASSISTANT", assistantText);
          await client.aiConversation.update({ where: { conversationId }, data: { updatedAt: new Date() } });
        }
        await writeAccessLog({ userId, facilityId, conversationId, action: "message_sent", provider: provider.name, model: provider.model, status: disconnected ? "interrupted" : assistantText ? "success" : "empty_response" });
        if (!disconnected && !res.writableEnded) {
          if (!assistantText) sendEvent(res, { error: "Le modèle n'a pas fourni de réponse. Réessayez." });
          sendEvent(res, { done: true });
          res.end();
        }
      } catch (error) {
        const rateLimited = error.message === "AI_PROVIDER_RATE_LIMITED";
        const accessDenied = error.message === "AI_PROVIDER_ACCESS_DENIED";
        await writeAccessLog({
          userId,
          facilityId,
          conversationId,
          action: "message_sent",
          provider: provider.name,
          model: provider.model,
          status: disconnected ? "interrupted" : rateLimited ? "rate_limited" : "provider_error",
        });
        if (!disconnected && !res.writableEnded) {
          const message = rateLimited
            ? "La limite gratuite ou la capacité temporaire de Cloudflare Workers AI est atteinte. Réessayez plus tard ; le quota gratuit se réinitialise quotidiennement selon les limites Cloudflare."
            : accessDenied
              ? "Cloudflare refuse l'accès à ce modèle avec la configuration actuelle. Aucun forfait payant ne sera activé ; vérifiez que le modèle choisi est disponible sur l'offre gratuite."
              : "Le service IA est momentanément indisponible. Réessayez dans quelques instants.";
          sendEvent(res, { error: message });
          res.end();
        }
      }
    } catch (error) {
      if (error.message === "AI_PROVIDER_NOT_CONFIGURED") {
        return res.status(503).json({ message: "Le fournisseur IA n'est pas encore configuré sur le serveur." });
      }
      console.error("Daily Health AI request failed:", error.message || "unknown");
      return res.status(503).json({ message: "Le service IA est momentanément indisponible." });
    }
  }
}
