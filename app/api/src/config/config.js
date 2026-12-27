import dotenv from "dotenv";

dotenv.config();

const mainConfig = {
  port: Number(process.env.PORT) || 8000,
  jwtSecret: process.env.JWT_SECRET,
  tokenExpiresIn: "7d",
};

export default mainConfig;
