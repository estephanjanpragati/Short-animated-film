// Reel 5 (study of 12 Dec): "आपकी ज़िंदगी की डायरी और स्वर्ग का तराज़ू". The clean DiaryShort render under the Hindi text.
import { makeStudyFinal, studyTiming } from "../study/StudyFinal";
import { WORDS } from "./words";
import { CAPS, CAP_TEXT } from "./captions";

export const DiaryFinal = makeStudyFinal({
  video: "study/diary.mp4", words: WORDS, caps: CAPS, capText: CAP_TEXT,
  badge: "“कभी सोचा है?” · सातवाँ दिन", q: "स्वर्ग में आपकी ज़िंदगी की", q2: "डायरी खोली गई… 📖", q2At: 7, capFromWord: 15,
  verses: [["2 कुरिन्थियों 5:10", 15, 25], ["1 पतरस 2:24", 97, 111], ["1 यूहन्ना 1:9", 111, 138], ["रोमियों 3:26", 138, 143]],
  lesson: { l1: "प्रेम + न्याय", l2: "= क्रूस", from: 143, to: 149 },
  next: { text: "अगली रील ▶ सबसे सुंदर तोहफ़ा 🎁", from: 149 },
  part: "हमारी सीरीज़ “कभी सोचा है?” · सातवाँ दिन", cta: "कमेंट में “आमीन” लिखिए 👇",
});
export const DIARY_FINAL_FRAMES = studyTiming(WORDS).total;
