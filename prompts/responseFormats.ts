export const ResponseFormats = {
   mpsOutreachMessages: {
      type: "object",
      properties: {
         message: {
            type: "string",
            description:
            "The complete first message, with paragraphs separated by blank lines. Plain text only."
         }
      },
      required: ["message"],
      additionalProperties: false
   }
}