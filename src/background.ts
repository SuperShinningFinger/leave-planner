import { publishCard } from "./card";
import { load } from "./model";

/** Keep the published cards (and their HTML + cards.css) up to date even when the page is closed. */
async function refresh(): Promise<void> {
  await publishCard(await load());
}

nt.on("data", () => {
  void refresh();
});
nt.on("card.refresh", () => {
  void refresh();
});
void refresh();
