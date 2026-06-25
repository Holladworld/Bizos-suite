export const ID_TYPES_BY_COUNTRY = {
  Nigeria: ['NIN', "Driver's License", 'International Passport', 'Voter Card'],
  'United States': ["Driver's License", 'US Passport', 'State ID', 'Permanent Resident Card'],
  'United Kingdom': ['Passport', "Driver's License", 'Biometric Residence Permit'],
  Australia: ['Passport', "Driver's License", 'Medicare Card'],
  Canada: ['Passport', "Driver's License", 'PR Card'],
  Germany: ['Passport', 'Personalausweis (ID Card)', 'Residence Permit'],
  Singapore: ['NRIC', 'Passport', 'Employment Pass'],
  'South Africa': ['ID Document', 'Passport'],
  Kenya: ['National ID', 'Passport'],
  India: ['Aadhaar', 'PAN Card', 'Passport'],
  UAE: ['Emirates ID', 'Passport'],
  Other: ['Passport', "Driver's License"],
}

export function getCountryIdTypes(country) {
  return ID_TYPES_BY_COUNTRY[country] || ID_TYPES_BY_COUNTRY.Other
}
