import client from "../client.js";
import bcrypt from "bcrypt";

const userSchema = client.user;

export async function authenticate(plainText, hashedPassword) {
  if (typeof plainText !== "string" || typeof hashedPassword !== "string") return false;
  return bcrypt.compare(plainText, hashedPassword);
}

export async function encryptPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Le mot de passe doit contenir au moins 8 caractères.");
  }
  return bcrypt.hash(password, 12);
}

export default userSchema;
