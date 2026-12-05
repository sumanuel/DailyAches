import {
  MIMOS_WITHOUT_PAIN,
  MIMOS_WITH_PAIN,
  buildMimoMessage,
  buildWhatsAppUrl,
  canSendMimos,
  toWhatsAppNumber,
} from "../mimos";

describe("toWhatsAppNumber", () => {
  it("keeps the digits of an international number", () => {
    expect(toWhatsAppNumber("+58 412 123-4567")).toBe("584121234567");
    expect(toWhatsAppNumber("0056 9 8765 4321")).toBe("56987654321");
  });

  it("refuses local, short, long or empty numbers", () => {
    for (const value of ["0412 123 4567", "412 1234567", "+12", "+1234567890123456", "", null]) {
      expect(toWhatsAppNumber(value)).toBeNull();
    }
  });
});

describe("buildMimoMessage", () => {
  it("names the person and the pain", () => {
    const message = buildMimoMessage("Ana", "Cabeza", () => 0);
    expect(message).toContain("Ana");
    expect(message).toContain("cabeza");
    expect(message).not.toMatch(/\{|\}/);
  });

  it("has other phrases for a day without pains", () => {
    const message = buildMimoMessage("Ana", undefined, () => 0);
    expect(message).toContain("Ana");
    expect(message).not.toMatch(/\{|\}/);
  });

  it("can reach every phrase and never goes past the last", () => {
    for (const [list, pain] of [[MIMOS_WITH_PAIN, "Muela"], [MIMOS_WITHOUT_PAIN, null]]) {
      const seen = new Set(
        list.map((_, i) => buildMimoMessage("Ana", pain, () => i / list.length)),
      );
      expect(seen.size).toBe(list.length);
      expect(buildMimoMessage("Ana", pain, () => 1)).toBeTruthy();
    }
  });
});

describe("buildWhatsAppUrl", () => {
  it("builds a wa.me link with the encoded message", () => {
    expect(buildWhatsAppUrl("+58 412 123 4567", "Hola & adiós")).toBe(
      "https://wa.me/584121234567?text=Hola%20%26%20adi%C3%B3s",
    );
  });

  it("is null without a usable number", () => {
    expect(buildWhatsAppUrl("0412 123 4567", "Hola")).toBeNull();
  });
});

describe("canSendMimos", () => {
  it("needs permission and a phone", () => {
    expect(canSendMimos({ whatsappEnabled: true, phone: "+58412" })).toBe(true);
    expect(canSendMimos({ whatsappEnabled: false, phone: "+58412" })).toBe(false);
    expect(canSendMimos({ whatsappEnabled: true, phone: "  " })).toBe(false);
    expect(canSendMimos(undefined)).toBe(false);
  });
});
