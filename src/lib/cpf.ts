function checkDigit(digits: string) {
  const sum = Array.from(digits).reduce(
    (total, digit, index) => total + Number(digit) * (digits.length + 1 - index),
    0,
  );
  const remainder = sum % 11;

  return remainder < 2 ? 0 : 11 - remainder;
}

export function isValidCpf(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;

  const base = cpf.slice(0, 9);
  const firstDigit = checkDigit(base);
  const secondDigit = checkDigit(base + firstDigit);

  return cpf.slice(9) === `${firstDigit}${secondDigit}`;
}
