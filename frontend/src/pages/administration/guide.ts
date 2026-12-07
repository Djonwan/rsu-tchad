/* Guide d'utilisation (guide.html). */
import type { Page } from "@/core/router";
import tpl from "./guide.html?raw";

const page: Page = () => ({ html: tpl });
export default page;
