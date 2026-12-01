import { CPF } from "./cpf";

describe("CPF", () => {
  it("should be able to create a valid CPF from text", () => {
    const validCpf = CPF.generate().value;
    const cpf = CPF.create(validCpf);

    expect(cpf.value).toEqual(validCpf);
  });

  it("should not be able to create an invalid CPF", () => {
    expect(() => {
      CPF.create("invalid-cpf-number");
    }).toThrow(Error);
  });
});
