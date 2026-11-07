import type { Lang } from "@/lib/i18n";

export type Status = "live" | "production" | "internal" | "soon";

export interface Work {
  name: string;
  tagline: Record<Lang, string>;
  category: Record<Lang, string>;
  meta: string;
  url: string | null;
  thumb: string | null;
  accent: string;
  status: Status;
  tags: string[];
  description: Record<Lang, string>;
}

// Only Eddy's own work (confirmed 2026-07-25). Client sites built with EAM are
// marked as such. Metrics intentionally omitted until client-verified.
export const work: Work[] = [
  {
    name: "Boxing Center — Portet",
    tagline: {
      en: "The arena, forged for the web.",
      fr: "L’arène, forgée pour le web.",
    },
    category: { en: "Immersive · WebGL · with EAM", fr: "Immersif · WebGL · avec EAM" },
    meta: "EAM · 2026",
    url: null,
    thumb: "/thumbs/boxing-center-portet.jpg",
    accent: "#E8001C",
    status: "production",
    tags: ["Immersive", "WebGL", "EAM"],
    description: {
      en: "An immersive WebGL site for a boxing club — the arena rebuilt for the browser, with a 3D atmosphere that hits as hard as the sport. Built with my studio, EAM.",
      fr: "Un site WebGL immersif pour un club de boxe — l’arène reconstruite pour le navigateur, avec une atmosphère 3D à la hauteur du sport. Réalisé avec mon studio, EAM.",
    },
  },
  {
    name: "Inlet",
    tagline: {
      en: "One form backend for every website.",
      fr: "Un seul backend de formulaires pour tous les sites.",
    },
    category: { en: "SaaS · Product", fr: "SaaS · Produit" },
    meta: "Product · 2026",
    url: "https://eam-inlet.vercel.app/",
    thumb: "/thumbs/inlet.jpg",
    accent: "#2563EB",
    status: "live",
    tags: ["SaaS", "Product", "Full-stack"],
    description: {
      en: "One form backend for every website — drop-in endpoints, spam filtering, and a clean dashboard. A product of my own, live in the wild.",
      fr: "Un seul backend de formulaires pour tous les sites — des endpoints prêts à l’emploi, un filtre anti-spam et un dashboard clair. Un produit à moi, en ligne.",
    },
  },
  {
    name: "ID Skillz",
    tagline: {
      en: "Creative agency — web, design, video, 3D.",
      fr: "Agence créative — web, design, vidéo, 3D.",
    },
    category: { en: "Creative agency", fr: "Agence créative" },
    meta: "2025",
    url: "https://id-skillz.vercel.app",
    thumb: "/thumbs/id-skillz.jpg",
    accent: "#B8A98C",
    status: "live",
    tags: ["Agency", "Web", "3D"],
    description: {
      en: "The site for a creative agency spanning web, design, video and 3D — a confident showcase that had to look as sharp as the work it presents.",
      fr: "Le site d’une agence créative — web, design, vidéo et 3D — une vitrine affirmée, aussi nette que les travaux qu’elle présente.",
    },
  },
  {
    name: "Marché de Mo’",
    tagline: {
      en: "Occitanie’s largest ethnic supermarket.",
      fr: "Le plus grand supermarché ethnique d’Occitanie.",
    },
    category: { en: "Commerce", fr: "Commerce" },
    meta: "2025",
    url: "https://marchedemov2.vercel.app/",
    thumb: "/thumbs/marche-de-mo.jpg",
    accent: "#1C6B35",
    status: "live",
    tags: ["Commerce", "Web", "Brand"],
    description: {
      en: "A digital storefront for one of the region’s largest ethnic supermarkets — promotions, catalogue and brand, built to move as fast as the aisles.",
      fr: "Une vitrine digitale pour l’un des plus grands supermarchés ethniques de la région — promotions, catalogue et marque, pensés pour aller aussi vite que les rayons.",
    },
  },
  {
    name: "Pièces Auto Colomiers",
    tagline: {
      en: "All brands. Quotes within 24h.",
      fr: "Toutes marques. Devis en 24h.",
    },
    category: { en: "E-commerce · Auto", fr: "E-commerce · Auto" },
    meta: "2025",
    url: "https://piece-auto-colomiers.vercel.app",
    thumb: "/thumbs/pieces-auto-colomiers.jpg",
    accent: "#0F2C5A",
    status: "live",
    tags: ["E-commerce", "Auto", "Catalogue"],
    description: {
      en: "An auto-parts e-commerce for every brand, with quotes turned around in 24 hours — a deep catalogue made simple to search and fast to buy.",
      fr: "Un e-commerce de pièces auto toutes marques, avec devis en 24h — un catalogue profond, rendu simple à chercher et rapide à commander.",
    },
  },
  {
    name: "JCBoyang Conseil",
    tagline: {
      en: "Commercial growth & transformation.",
      fr: "Croissance commerciale & transformation.",
    },
    category: { en: "Corporate · with EAM", fr: "Corporate · avec EAM" },
    meta: "EAM · 2024",
    url: "https://www.jcbo-conseil.com/",
    thumb: "/thumbs/jcboyang-conseil.jpg",
    accent: "#1C2B3A",
    status: "live",
    tags: ["Corporate", "Web", "EAM"],
    description: {
      en: "A corporate site for a commercial-growth consultancy — measured, credible, and built to win trust at first scroll. Delivered with EAM.",
      fr: "Un site corporate pour un cabinet de croissance commerciale — sobre, crédible, conçu pour inspirer confiance dès le premier scroll. Livré avec EAM.",
    },
  },
  {
    name: "The Signal",
    tagline: {
      en: "Cameroon’s social-intelligence engine.",
      fr: "Le moteur d’intelligence sociale du Cameroun.",
    },
    category: { en: "Data · Intelligence", fr: "Data · Intelligence" },
    meta: "In build · 2026",
    url: null,
    thumb: null,
    accent: "#4CC9FF",
    status: "soon",
    tags: ["Data", "Intelligence", "Product"],
    description: {
      en: "A social-intelligence engine that turns the noise of an entire country into signal — trends, sentiment and stories, in real time. In build.",
      fr: "Un moteur d’intelligence sociale qui transforme le bruit de tout un pays en signal — tendances, sentiment et récits, en temps réel. En cours.",
    },
  },
  {
    name: "App Market",
    tagline: {
      en: "A launchpad where makers ship products live.",
      fr: "Une rampe de lancement pour les créateurs.",
    },
    category: { en: "Product · Marketplace", fr: "Produit · Marketplace" },
    meta: "In build · 2026",
    url: null,
    thumb: null,
    accent: "#8A7DFF",
    status: "soon",
    tags: ["Product", "Marketplace", "Community"],
    description: {
      en: "A launchpad where makers ship products live and get seen — part marketplace, part community, part stage. My own product, in build.",
      fr: "Une rampe de lancement où les créateurs publient leurs produits en direct et se font voir — marketplace, communauté et scène à la fois. Mon produit, en cours.",
    },
  },
  {
    name: "DecoShop — Digital Ecosystem",
    tagline: {
      en: "Driver app, admin dashboard, live inventory.",
      fr: "App livreur, dashboard admin, inventaire temps réel.",
    },
    category: { en: "Internal · Logistics", fr: "Interne · Logistique" },
    meta: "NDA · 2024",
    url: null,
    thumb: null,
    accent: "#2C3E50",
    status: "internal",
    tags: ["Internal", "Logistics", "Full-stack"],
    description: {
      en: "A full digital ecosystem — a driver app, an admin dashboard and live inventory, wired together into one operation. Internal build under NDA.",
      fr: "Un écosystème digital complet — une app livreur, un dashboard admin et un inventaire temps réel, reliés en une seule opération. Build interne sous NDA.",
    },
  },
  {
    name: "HelloPhone Studio",
    tagline: {
      en: "Poster generator — a promo in 2 minutes.",
      fr: "Générateur d’affiches — une promo en 2 minutes.",
    },
    category: { en: "Internal · Generative", fr: "Interne · Génératif" },
    meta: "NDA · 2025",
    url: null,
    thumb: null,
    accent: "#FF5F00",
    status: "internal",
    tags: ["Internal", "Generative", "Tool"],
    description: {
      en: "A poster generator that turns a promo into finished artwork in two minutes — templates, brand rules and export, automated. Internal tool under NDA.",
      fr: "Un générateur d’affiches qui transforme une promo en visuel fini en deux minutes — templates, règles de marque et export, automatisés. Outil interne sous NDA.",
    },
  },
];
