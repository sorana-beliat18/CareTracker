const name =
  process.env.CLINIC_NAME ||
  "Spitalul Clinic Județean de Urgență „Pius Brînzeu” Timișoara";
const address =
  process.env.CLINIC_ADDRESS ||
  "Bulevardul Liviu Rebreanu 156, 300723 Timișoara, Romania";
const phone = process.env.CLINIC_PHONE || "0356 433 111";
const hours = process.env.CLINIC_HOURS || "Open 24/7";
const directions = new URL("https://www.google.com/maps/dir/");
directions.searchParams.set("api", "1");
directions.searchParams.set("destination", address);

export const clinicDetails = Object.freeze({
  name,
  address,
  phone,
  hours,
  directionsUrl: directions.toString()
});
