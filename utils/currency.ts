const CVE_TO_EUR = 0.0093;

export const formatCVE = (amount: number): string => {
  return `${amount.toFixed(2)} CVE`;
};

export const formatEUR = (amount: number): string => {
  return `€${(amount * CVE_TO_EUR).toFixed(2)}`;
};

export const cveToEur = (cve: number): number => {
  return cve * CVE_TO_EUR;
};

export const eurToCve = (eur: number): number => {
  return eur / CVE_TO_EUR;
};
