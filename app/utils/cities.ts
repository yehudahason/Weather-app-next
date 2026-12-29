export function getCountryName(code: string) {
  const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
  return regionNames.of(code);
}

export function normalize(str: string) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/['‘’]/g, "") // remove all apostrophes
    .replace(/[^a-z0-9]/g, ""); // remove everything else
}

export function toEnglish(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
