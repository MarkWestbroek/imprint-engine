import type { Catalog } from "@imprint/content-core";

/**
 * The fixed texts of the standard widgets, per language (design/meertaligheid.md
 * layer 2). What a visitor reads; the hints for the editor (a widget that
 * still needs a model or a URL) stay with the admin's language. A new
 * language is one more entry here. The Polish texts are a first translation,
 * to be read by a Polish speaker.
 */
export type WidgetMessages = {
  nothingYet: string;
  noPhotos: string;
  noPosts: string;
  noHeadings: string;
  couldNotLoad: (host: string, error: string) => string;
  noPhotosOn: (host: string) => string;
  openAlbumOn: (host: string) => string;
  video: string;
  embeddedContent: string;
  downloadAudio: string;
  pdfNotShown: string;
  downloadIt: string;
  downloadPdf: string;
  breadcrumb: string;
  previous: string;
  next: string;
  /** The word before a photo's number: "Photo 3". */
  photo: string;
  /** Read out after a link that opens a new tab. */
  opensInNewTab: string;
  /** Label of the switch between a video's versions (e.g. two soundtracks). */
  chooseVersion: string;
  playVideo: string;
  pauseVideo: string;
  openFullPage: string;
  /** The score widget: its drawing, its links and its player. */
  score: string;
  scoreTimeBar: string;
  scorePlaySound: string;
  scoreOpenSection: string;
  scoreSounds: string;
  scoreWithPart: string;
  scorePlace: string;
  scoreBelow: string;
  scoreCorner: string;
  scoreOver: string;
  scoreNone: string;
  play: string;
  pause: string;
  fullscreen: string;
  leaveFullscreen: string;
  scoreDragHint: string;
};

export const messages = {
  en: {
    nothingYet: "Nothing here yet.",
    noPhotos: "No photos yet.",
    noPosts: "No posts yet.",
    noHeadings: "No headings on this page yet.",
    couldNotLoad: (host, error) => `Could not load ${host}: ${error}`,
    noPhotosOn: (host) => `No previewable photos on ${host}.`,
    openAlbumOn: (host) => `Open album on ${host}`,
    video: "Video",
    embeddedContent: "Embedded content",
    downloadAudio: "Download audio",
    pdfNotShown: "Your browser cannot show the PDF here.",
    downloadIt: "Download it",
    downloadPdf: "Download PDF",
    breadcrumb: "Breadcrumb",
    previous: "Previous",
    next: "Next",
    photo: "Photo",
    opensInNewTab: "opens in a new tab",
    chooseVersion: "Choose a version",
    playVideo: "Play video",
    pauseVideo: "Pause video",
    openFullPage: "Open as a full page",
    score: "Score",
    scoreTimeBar: "Time bar",
    scorePlaySound: "Play this sound in MusicBrain",
    scoreOpenSection: "Open this part as separate tracks in MusicBrain",
    scoreSounds: "Sounds",
    scoreWithPart: "with its part",
    scorePlace: "Place of the score",
    scoreBelow: "Below the film",
    scoreCorner: "In the corner",
    scoreOver: "Over the film",
    scoreNone: "Film only",
    play: "Play",
    pause: "Pause",
    fullscreen: "Full screen",
    leaveFullscreen: "Leave full screen",
    scoreDragHint: "Drag to another corner; double click to enlarge",
  },
  nl: {
    nothingYet: "Hier staat nog niets.",
    noPhotos: "Nog geen foto's.",
    noPosts: "Nog geen berichten.",
    noHeadings: "Deze pagina heeft nog geen koppen.",
    couldNotLoad: (host, error) => `${host} laden lukt niet: ${error}`,
    noPhotosOn: (host) => `Geen foto's om te tonen op ${host}.`,
    openAlbumOn: (host) => `Album openen op ${host}`,
    video: "Video",
    embeddedContent: "Ingesloten inhoud",
    downloadAudio: "Audio downloaden",
    pdfNotShown: "Je browser kan de pdf hier niet tonen.",
    downloadIt: "Download de pdf",
    downloadPdf: "Pdf downloaden",
    breadcrumb: "Kruimelpad",
    previous: "Vorige",
    next: "Volgende",
    photo: "Foto",
    opensInNewTab: "opent in een nieuw tabblad",
    chooseVersion: "Kies een versie",
    playVideo: "Video afspelen",
    pauseVideo: "Video pauzeren",
    openFullPage: "Open als volledige pagina",
    score: "Partituur",
    scoreTimeBar: "Tijdsbalk",
    scorePlaySound: "Speel deze klank in MusicBrain",
    scoreOpenSection: "Open dit deel als losse sporen in MusicBrain",
    scoreSounds: "Klanken",
    scoreWithPart: "met partij",
    scorePlace: "Plaats van de partituur",
    scoreBelow: "Onder de film",
    scoreCorner: "In de hoek",
    scoreOver: "Over de film",
    scoreNone: "Alleen film",
    play: "Afspelen",
    pause: "Pauze",
    fullscreen: "Volledig scherm",
    leaveFullscreen: "Volledig scherm sluiten",
    scoreDragHint: "Sleep naar een andere hoek; dubbelklik om te vergroten",
  },
  pl: {
    nothingYet: "Tu jeszcze nic nie ma.",
    noPhotos: "Nie ma jeszcze zdjęć.",
    noPosts: "Nie ma jeszcze wpisów.",
    noHeadings: "Ta strona nie ma jeszcze nagłówków.",
    couldNotLoad: (host, error) => `Nie udało się wczytać ${host}: ${error}`,
    noPhotosOn: (host) => `Brak zdjęć do wyświetlenia na ${host}.`,
    openAlbumOn: (host) => `Otwórz album na ${host}`,
    video: "Wideo",
    embeddedContent: "Osadzona treść",
    downloadAudio: "Pobierz nagranie",
    pdfNotShown: "Twoja przeglądarka nie może tu wyświetlić pliku PDF.",
    downloadIt: "Pobierz plik PDF",
    downloadPdf: "Pobierz PDF",
    breadcrumb: "Ścieżka nawigacji",
    previous: "Poprzednie",
    next: "Następne",
    photo: "Zdjęcie",
    opensInNewTab: "otwiera się w nowej karcie",
    chooseVersion: "Wybierz wersję",
    playVideo: "Odtwórz wideo",
    pauseVideo: "Wstrzymaj wideo",
    openFullPage: "Otwórz na całej stronie",
    score: "Partytura",
    scoreTimeBar: "Oś czasu",
    scorePlaySound: "Zagraj to brzmienie w MusicBrain",
    scoreOpenSection: "Otwórz ten fragment jako osobne ścieżki w MusicBrain",
    scoreSounds: "Brzmienia",
    scoreWithPart: "z partią",
    scorePlace: "Położenie partytury",
    scoreBelow: "Pod filmem",
    scoreCorner: "W rogu",
    scoreOver: "Na filmie",
    scoreNone: "Tylko film",
    play: "Odtwórz",
    pause: "Pauza",
    fullscreen: "Pełny ekran",
    leaveFullscreen: "Zamknij pełny ekran",
    scoreDragHint: "Przeciągnij do innego rogu; kliknij dwukrotnie, aby powiększyć",
  },
} satisfies Catalog<WidgetMessages>;
