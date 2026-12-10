/**
 * Fala Canadá – ponto de entrada do front-end.
 * Fontes servidas pelo próprio site (sem Google Fonts: nenhum dado de quem usa vai para terceiros).
 */
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./styles/app.css";
import { initPwa } from "./pwa/install";
import "./app.js";

initPwa();
