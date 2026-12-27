export function basisClass(text = "") {
  if (text === "User measured") return "basis basis-user";
  if (text.startsWith("Assumption")) return "basis basis-assumed";
  return "basis basis-ref";
}