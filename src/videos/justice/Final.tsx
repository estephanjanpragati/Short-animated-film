// Reel 4 (study of 12 Dec): "अगर परमेश्वर प्रेम है, तो सब स्वर्ग क्यों नहीं जाते?". The clean JusticeShort render under the Hindi text.
import { makeStudyFinal, studyTiming } from "../study/StudyFinal";
import { WORDS } from "./words";
import { CAPS, CAP_TEXT } from "./captions";

export const JusticeFinal = makeStudyFinal({
  video: "study/justice.mp4", words: WORDS, caps: CAPS, capText: CAP_TEXT,
  badge: "“कभी सोचा है?” · छठा दिन", q: "अगर परमेश्वर प्रेम है… 🤔", q2: "तो सब स्वर्ग क्यों नहीं जाते?", q2At: 4, capFromWord: 12,
  verses: [["नीतिवचन 17:15", 44, 59], ["रोमियों 6:23", 78, 92], ["यशायाह 59:2", 92, 99], ["इफिसियों 2:8-9", 115, 129]],
  lesson: { l1: "परमेश्वर =", l2: "प्रेम + न्याय", from: 59, to: 78 },
  next: { text: "अगली रील ▶ ज़िंदगी की डायरी और तराज़ू", from: 136 },
  part: "हमारी सीरीज़ “कभी सोचा है?” · छठा दिन", cta: "आपका क्या सवाल है? कमेंट करें 👇",
});
export const JUSTICE_FINAL_FRAMES = studyTiming(WORDS).total;
