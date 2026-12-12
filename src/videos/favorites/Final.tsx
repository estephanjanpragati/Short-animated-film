// Reel 2 (study of 12 Dec): "पापा का लाडला एक, मम्मी का दूसरा", Genesis 25:27-28. The clean FavoritesShort render under the Hindi text.
import { makeStudyFinal, studyTiming } from "../study/StudyFinal";
import { WORDS } from "./words";
import { CAPS, CAP_TEXT } from "./captions";

export const FavoritesFinal = makeStudyFinal({
  video: "study/favorites.mp4", words: WORDS, caps: CAPS, capText: CAP_TEXT,
  badge: "“कभी सोचा है?” · पाँचवाँ दिन", q: "पापा का लाडला एक, मम्मी का लाडला दूसरा… 😳", q2: "बाइबल का एक घर, जो अंदर से टूट गया 💔", q2At: 9, capFromWord: 18,
  verses: [["उत्पत्ति 25:27", 18, 31], ["उत्पत्ति 25:28", 31, 55], ["उत्पत्ति 25:23", 95, 107], ["उत्पत्ति 27:1-4", 126, 146], ["कुलुस्सियों 3:21", 146, 154]],
  lesson: { l1: "प्यार बराबर,", l2: "दिल एक", from: 154, to: 165 },
  next: { text: "अगली रील ▶ रिबका की चाल", from: 177 },
  part: "हमारी सीरीज़ “कभी सोचा है?” · पाँचवाँ दिन", cta: "क्या आपने घर में पक्षपात देखा है? 👇",
});
export const FAVORITES_FINAL_FRAMES = studyTiming(WORDS).total;
