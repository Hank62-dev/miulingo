import { describe, expect, it } from "vitest";
import { isVoaArticle, pickWords, readArticleHtml, readFeed } from "./sources";

describe("pickWords", () => {
  const csv = [
    "headword,pos,CEFR,CoreInventory 1,CoreInventory 2,Threshold",
    "a,determiner,A1,,,",
    "teacher,noun,A1,Education,,",
    'bread,noun,A1,"Food and drink",,',
    "headline,noun,A1,\"News, lifestyles and current affairs\",,",
    "grey/gray,adjective,A1,Colours,,",
    "gray/grey,noun,A1,Colours,,",
    "grey,noun,A1,Colours,,",
    "French,adjective,A1,,,",
    "a.m./am,adverb,A1,,,",
    "abandon,verb,B1,,,",
  ].join("\r\n");
  it("keeps useful words of the level, once each", () => {
    expect(pickWords(csv, "A1").map((w) => w.word)).toEqual(["teacher", "bread", "headline", "grey", "gray"]);
    expect(pickWords(csv, "B1")).toEqual([{ word: "abandon", pos: "verb" }]);
  });
  it("filters by topic, even one with a comma in its name", () => {
    expect(pickWords(csv, "A1", "News, lifestyles and current affairs").map((w) => w.word)).toEqual(["headline"]);
  });
});

describe("VOA", () => {
  it("accepts only its own article pages", () => {
    expect(isVoaArticle("https://learningenglish.voanews.com/a/total-lunar-eclipse/8005741.html")).toBe(true);
    for (const bad of [
      "https://learningenglish.voanews.com/a/8010609.html",
      "http://learningenglish.voanews.com/a/x/1.html",
      "https://learningenglish.voanews.com.evil.com/a/x/1.html",
      "https://evil.com/?u=https://learningenglish.voanews.com/a/x/1.html",
      "https://learningenglish.voanews.com/a/../x/1.html",
    ])
      expect(isVoaArticle(bad)).toBe(false);
  });
  it("lists articles and leaves out audio-only items", () => {
    const xml = `<rss><item><title>Cats &amp; Dogs </title><link>https://learningenglish.voanews.com/a/cats/1.html</link><pubDate>Mon, 17 Mar 2025 22:05:00 +0000</pubDate></item>
      <item><title>Audio</title><link>https://learningenglish.voanews.com/a/2.html</link></item></rss>`;
    expect(readFeed(xml)).toEqual([{ title: "Cats & Dogs", url: "https://learningenglish.voanews.com/a/cats/1.html", date: "2025-03-17T22:05:00.000Z" }]);
  });
  it("reads the paragraphs and nothing around them", () => {
    const html = `<p>menu</p><div class="wsw"><script>x</script><p>It&#x27;s <strong>round</strong>.</p><p>____</p><h2 class="wsw__h2">Words in This Story</h2></div><div class="footer-toolbar"><p>share</p></div><div id="comments"><p>hi</p></div>`;
    expect(readArticleHtml(html)).toBe("It's round.\n\nWords in This Story");
    expect(readArticleHtml("<p>no article</p>")).toBe("");
  });
});
