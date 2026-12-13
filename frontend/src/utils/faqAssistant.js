function normalize(value) {
  return ` ${value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
}

function hasAny(question, phrases) {
  return phrases.some((phrase) => question.includes(normalize(phrase)));
}

function clinicPageLink() {
  return { href: "/clinic", label: "View clinic location" };
}

function phoneLink(clinic) {
  const phone = clinic?.phone;
  const dialablePhone = phone?.replace(/[^\d+]/g, "");

  return dialablePhone
    ? { href: `tel:${dialablePhone}`, label: `Call ${phone}` }
    : clinicPageLink();
}

export function getFaqAnswer(input, clinic) {
  const question = normalize(input);

  if (hasAny(question, [
    "emergency",
    "urgent",
    "life threatening",
    "chest pain",
    "difficulty breathing",
    "cannot breathe",
    "cant breathe",
    "shortness of breath",
    "unconscious",
    "severe bleeding",
    "severe pain"
  ])) {
    return {
      text: "If you may be experiencing a medical emergency, call 112 in Romania or go to the nearest emergency department now. Do not wait for a chat response."
    };
  }

  if (hasAny(question, [
    "medical advice",
    "health problem",
    "health advice",
    "diagnosis",
    "diagnose",
    "symptom",
    "pain",
    "fever",
    "headache",
    "cough",
    "rash",
    "illness",
    "injury",
    "sick",
    "ill",
    "medicine",
    "medication",
    "prescription",
    "treatment for",
    "what should i take",
    "what should i do about",
    "am i sick"
  ])) {
    return {
      text: "I can’t diagnose conditions or recommend treatment or medication. Please contact a qualified clinician for medical advice.",
      link: phoneLink(clinic)
    };
  }

  if (hasAny(question, ["hello", "hi", "hey", "good morning", "good afternoon"])) {
    return {
      text: "Hello! I can help with clinic location and directions, opening hours, contact details, appointments, and the waiting queue. I can’t provide medical advice."
    };
  }

  if (hasAny(question, ["appointment", "book", "booking", "reschedule", "cancel appointment"])) {
    return {
      text: "To book an appointment, sign in with your patient account and use the appointment form on your dashboard. Choose a department, doctor, date and time, then confirm.",
      link: { href: "/login", label: "Sign in" }
    };
  }

  if (hasAny(question, ["queue", "waiting", "join queue", "wait time"])) {
    return {
      text: "Sign in with your patient account, open Queue, and choose Join Queue. You can check your position there; you can also leave the queue while your status is Waiting.",
      link: { href: "/login", label: "Sign in" }
    };
  }

  if (hasAny(question, ["phone", "phone number", "call", "contact"])) {
    return {
      text: clinic?.phone
        ? `You can call the clinic at ${clinic.phone}.`
        : "Please open the clinic location page for current contact details.",
      link: phoneLink(clinic)
    };
  }

  if (hasAny(question, ["hours", "opening", "open", "24 7", "nonstop"])) {
    return {
      text: clinic?.hours
        ? `The listed opening hours are: ${clinic.hours}.`
        : "Please open the clinic location page for current opening hours.",
      link: clinicPageLink()
    };
  }

  if (hasAny(question, ["directions", "map", "navigate", "route"])) {
    return {
      text: clinic?.address
        ? `The clinic is at ${clinic.address}. Open Google Maps for directions.`
        : "Open the clinic location page to view the address and directions.",
      link: clinic?.directionsUrl
        ? { href: clinic.directionsUrl, label: "Open directions in Google Maps", external: true }
        : clinicPageLink()
    };
  }

  if (hasAny(question, ["address", "location", "where", "located"])) {
    return {
      text: clinic?.address
        ? `${clinic.name ? `${clinic.name} is at ` : "The clinic is at "}${clinic.address}.`
        : "Please open the clinic location page for the current address.",
      link: clinicPageLink()
    };
  }

  return {
    text: "I can answer questions about clinic location, directions, opening hours, contact details, appointments, and the waiting queue. For anything else, please contact the clinic.",
    link: phoneLink(clinic)
  };
}
