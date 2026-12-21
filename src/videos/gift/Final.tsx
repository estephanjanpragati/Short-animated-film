// Reel 6 (study of 12 Dec, Christmas special): "सबसे सुंदर तोहफ़ा… जो किसी ने खोला ही नहीं". The clean GiftShort render under the Hindi text.
import { makeStudyFinal, studyTiming } from "../study/StudyFinal";
import { WORDS } from "./words";
import { CAPS, CAP_TEXT } from "./captions";

export const GiftFinal = makeStudyFinal({
  video: "study/gift.mp4", words: WORDS, caps: CAPS, capText: CAP_TEXT,
  badge: "🎄 क्रिसमस स्पेशल", q: "सबसे सुंदर तोहफ़ा…", q2: "जो किसी ने खोला ही नहीं 🎁", q2At: 7, capFromWord: 17,
  verses: [["रोमियों 6:23", 28, 40], ["इफिसियों 2:8", 40, 49], ["यूहन्ना 1:12", 54, 63], ["1 यूहन्ना 1:9", 63, 74], ["यूहन्ना 17:3", 100, 113]],
  lesson: { l1: "लो → खोलो", l2: "→ इस्तेमाल करो", from: 74, to: 100 },
  next: { text: "अगली रील ▶ माफ़ी मिल गई… तो ज़ख़्म क्यों?", from: 113 },
  part: "🎄 मेरी क्रिसमस · Bible Stories For You", cta: "कमेंट में लिखिए: “मैंने तोहफ़ा खोला” 🎁",
});
export const GIFT_FINAL_FRAMES = studyTiming(WORDS).total;
