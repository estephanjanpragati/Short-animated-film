// Reel 3 (study of 12 Dec): "आशीष की चोरी", Genesis 27. The clean BlessingShort render under the Hindi text.
import { makeStudyFinal, studyTiming } from "../study/StudyFinal";
import { WORDS } from "./words";
import { CAPS, CAP_TEXT } from "./captions";

export const BlessingFinal = makeStudyFinal({
  video: "study/blessing.mp4", words: WORDS, caps: CAPS, capText: CAP_TEXT,
  badge: "बाइबल: शुरू से अंत तक · उत्पत्ति 27", q: "माँ ने बेटे को बकरी की खाल पहनाई! 😳", q2: "अंधे पिता को धोखा देने…", q2At: 10, capFromWord: 16,
  verses: [["उत्पत्ति 27:1-4", 16, 39], ["उत्पत्ति 27:5-10", 39, 63], ["उत्पत्ति 27:11-12", 63, 89], ["उत्पत्ति 27:15-16", 107, 124],
    ["उत्पत्ति 27:22-23", 124, 144], ["उत्पत्ति 25:23", 153, 163]],
  lesson: { l1: "चाल नहीं,", l2: "भरोसा", from: 168, to: 198 },
  part: "बाइबल: शुरू से अंत तक · उत्पत्ति 27", cta: "आप कहाँ परमेश्वर की “मदद” कर रहे हैं? 👇",
});
export const BLESSING_FINAL_FRAMES = studyTiming(WORDS).total;
