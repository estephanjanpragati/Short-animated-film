import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { CastSheet } from "./videos/mark/CastSheet";
import { MarkShort, MARK_FRAMES } from "./videos/mark/Mark";
import { NoahShort, NOAH_FRAMES } from "./videos/noah/Noah";
import { CainShort, CAIN_FRAMES } from "./videos/cain/Cain";
import { CoverShort, COVER_FRAMES } from "./videos/cover/Cover";
import { MountainsShort, MOUNTAINS_FRAMES } from "./videos/mountains/Mountains";
import { AbrahamShort, ABRAHAM_FRAMES } from "./videos/abraham/Abraham";
import { AaronShort, AARON_FRAMES } from "./videos/aaron/Aaron";
import { Paul1Short, PAUL1_FRAMES } from "./videos/paul1/Paul1";
import { Paul2Short, PAUL2_FRAMES } from "./videos/paul2/Paul2";
import { Paul3Short, PAUL3_FRAMES } from "./videos/paul3/Paul3";
import { Paul4Short, PAUL4_FRAMES } from "./videos/paul4/Paul4";
import { Paul5Short, PAUL5_FRAMES } from "./videos/paul5/Paul5";
import { BabelShort, BABEL_FRAMES } from "./videos/babel/Babel";
import { AbramShort, ABRAM_FRAMES } from "./videos/abram/Abram";
import { LazarusShort, LAZARUS_FRAMES } from "./videos/lazarus/Lazarus";
import { EsauShort, ESAU_FRAMES } from "./videos/esau/Esau";
import { BlessingShort, BLESSING_FRAMES } from "./videos/blessing/Blessing";
import { BlessingFinal, BLESSING_FINAL_FRAMES } from "./videos/blessing/Final";
import { FavoritesShort, FAVORITES_FRAMES } from "./videos/favorites/Favorites";
import { FavoritesFinal, FAVORITES_FINAL_FRAMES } from "./videos/favorites/Final";
import { JusticeShort, JUSTICE_FRAMES } from "./videos/justice/Justice";
import { JusticeFinal, JUSTICE_FINAL_FRAMES } from "./videos/justice/Final";
import { DiaryShort, DIARY_FRAMES } from "./videos/diary/Diary";
import { DiaryFinal, DIARY_FINAL_FRAMES } from "./videos/diary/Final";
import { GiftShort, GIFT_FRAMES } from "./videos/gift/Gift";
import { GiftFinal, GIFT_FINAL_FRAMES } from "./videos/gift/Final";
import { BirthrightShort, BIRTHRIGHT_FRAMES } from "./videos/birthright/Birthright";
import { BirthrightRealShort, BIRTHRIGHT_REAL_FRAMES } from "./videos/brreal/BirthrightReal";
import { BirthrightToonShort, BIRTHRIGHT_TOON_FRAMES } from "./videos/birthright/BirthrightToon";
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MarkShort" component={MarkShort} durationInFrames={MARK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="NoahShort" component={NoahShort} durationInFrames={NOAH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CainShort" component={CainShort} durationInFrames={CAIN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CoverShort" component={CoverShort} durationInFrames={COVER_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ lang: "en" }} />
    <Composition id="MountainsShort" component={MountainsShort} durationInFrames={MOUNTAINS_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ lang: "en" }} />
    <Composition id="AbrahamShort" component={AbrahamShort} durationInFrames={ABRAHAM_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ lang: "en" }} />
    <Composition id="AaronShort" component={AaronShort} durationInFrames={AARON_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ lang: "en" }} />
    <Composition id="Paul1Short" component={Paul1Short} durationInFrames={PAUL1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Paul2Short" component={Paul2Short} durationInFrames={PAUL2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Paul3Short" component={Paul3Short} durationInFrames={PAUL3_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Paul4Short" component={Paul4Short} durationInFrames={PAUL4_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Paul5Short" component={Paul5Short} durationInFrames={PAUL5_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BabelShort" component={BabelShort} durationInFrames={BABEL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="AbramShort" component={AbramShort} durationInFrames={ABRAM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LazarusShort" component={LazarusShort} durationInFrames={LAZARUS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EsauShort" component={EsauShort} durationInFrames={ESAU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BlessingShort" component={BlessingShort} durationInFrames={BLESSING_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BlessingFinal" component={BlessingFinal} durationInFrames={BLESSING_FINAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FavoritesShort" component={FavoritesShort} durationInFrames={FAVORITES_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FavoritesFinal" component={FavoritesFinal} durationInFrames={FAVORITES_FINAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JusticeShort" component={JusticeShort} durationInFrames={JUSTICE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JusticeFinal" component={JusticeFinal} durationInFrames={JUSTICE_FINAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DiaryShort" component={DiaryShort} durationInFrames={DIARY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DiaryFinal" component={DiaryFinal} durationInFrames={DIARY_FINAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GiftShort" component={GiftShort} durationInFrames={GIFT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GiftFinal" component={GiftFinal} durationInFrames={GIFT_FINAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BirthrightShort" component={BirthrightShort} durationInFrames={BIRTHRIGHT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BirthrightToonShort" component={BirthrightToonShort} durationInFrames={BIRTHRIGHT_TOON_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BirthrightRealShort" component={BirthrightRealShort} durationInFrames={BIRTHRIGHT_REAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
