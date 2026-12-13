import { z } from "zod";
import { CEFR_LEVELS } from "@/lib/ai/schema";
import { CONTEXT_LIMITS } from "@/lib/contexts";
import { DEFAULT_LANGUAGE, LANGUAGE_CODES } from "@/lib/languages";

/** Standalone password validator reused by register, reset and change. */
export const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter ao menos 8 caracteres.")
  .max(200);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome (mín. 2 caracteres).").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(255),
  password: passwordSchema,
  // The learner's self-declared CEFR level; defaults to A2 if unset/invalid.
  englishLevel: z.enum(CEFR_LEVELS).catch("A2"),
  // The learner's native language (ISO code). Used by the in-app translator.
  // Defaults to pt-BR if missing/invalid so existing forms keep working.
  nativeLanguage: z.enum(LANGUAGE_CODES as [string, ...string[]]).catch(DEFAULT_LANGUAGE),
});

/** Standalone level validator reused by the settings action. */
export const englishLevelSchema = z.enum(CEFR_LEVELS);

/** Standalone native-language validator reused by the settings action. */
export const nativeLanguageSchema = z.enum(LANGUAGE_CODES as [string, ...string[]]);

/** A conversation context, as written in settings (see lib/contexts.ts). */
export const conversationContextSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Dê um nome ao contexto.")
    .max(CONTEXT_LIMITS.name, `O nome pode ter até ${CONTEXT_LIMITS.name} caracteres.`),
  prompt: z
    .string()
    .trim()
    .min(
      CONTEXT_LIMITS.promptMin,
      "Descreva a conversa com um pouco mais de detalhe: quem é a pessoa, onde vocês estão.",
    )
    .max(
      CONTEXT_LIMITS.promptMax,
      `A descrição pode ter até ${CONTEXT_LIMITS.promptMax} caracteres.`,
    ),
});

/** A context's id, as the client sends it back. */
export const contextIdSchema = z.string().uuid();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(255),
  password: z.string().min(1, "Informe a senha.").max(200),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(255),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20).max(200),
    password: passwordSchema,
    confirm: passwordSchema,
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "As senhas não coincidem.",
  });

export const changePasswordSchema = z
  .object({
    current: passwordSchema,
    password: passwordSchema,
    confirm: passwordSchema,
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "As senhas não coincidem.",
  })
  .refine((d) => d.current !== d.password, {
    path: ["password"],
    message: "A nova senha deve ser diferente da atual.",
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type NativeLanguageInput = z.infer<typeof nativeLanguageSchema>;
export type ConversationContextInput = z.infer<typeof conversationContextSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
