import { readFileSync, existsSync } from "fs";
import path from "path";
import { neon } from "@neondatabase/serverless";

// Load .env.local or .env if DATABASE_URL is not already in process.env
function loadEnvFile(filename) {
  const filePath = path.join(process.cwd(), filename);
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("ERROR: DATABASE_URL is not set. Copy .env.example to .env.local and add your Neon URL.");
  process.exit(1);
}

const sql = neon(databaseUrl);

const SEED_ITEMS = [
  {
    slug: "boba-ai",
    title: "Boba AI",
    subtitle: "Fully Automated workflow",
    category: "project",
    status: "published",
    coverImage: "/assets/boba.png",
    coverHeight: 496,
    hasCaseStudy: true,
    sortOrder: 1,
    caseStudy: {
      tagline: "Simple workflows. Powerful automation",
      liveUrl: "",
      overviewParagraphs: [
        "The rise of Artificial Intelligence has led to almost everything we do now being so easy that it feels like a cheat. we no longer browse for hours searching for information or struggle to get it on the internet. With just a prompt we can get whatever we need.",
        "The same goes for manual operations, they’re now being automated with artificial intelligence. This is supposed to be easy with artificial intelligence, i.e. automating workflow operations. But when i was doing my research on AI automation workflow software, I didn’t find it easy to use. It felt like i needed a course just to navigate the dashboard and a Diploma to create my first workflow.",
        "So my solution to this is Boba AI.",
        "This isn’t like other traditional workflow software. Instead of giving yourself the trouble to automate your workflow, let Boba ai handle the workflow creation and management. It doesn’t matter whether you haven’t done automation or are an expert in it. Boba ai bridges the gap **between wanting something automated and knowing how to build it.**",
      ],
      sections: [
        {
          id: "onboarding",
          heading: "Onboarding",
          paragraphs: [
            "Traditional workflow makes onboarding feel like signing pension documents. Endless setup, forced configuration, eventually making users quit before they even get to test the product.",
            "So i decided to make Boba AI simple to go about, so that users can get on immediately to start building workflows.",
          ],
          imageUrl: "/assets/boba-screen-1.png?v=2",
          imageAlt: "Boba AI - Onboarding Screen",
          imageSize: "wide",
        },
        {
          id: "home-page",
          heading: "Home page",
          paragraphs: [
            "After the onboarding, Users shouldn’t feel overwhelmed by the amount of icons for navigation or buttons whose purpose isn’t immediately clear.",
            "Navigating the homepage should feel like a natural sequence not like a maze. users prioritize simple, focused screens over those that try to do to much at once. I want to make users know the next thing to do when they land on the home page not pausing and trying to figure out what matters.",
          ],
          imageUrl: "/assets/boba-homepage.png?v=2",
          imageAlt: "Boba AI - Home page Screen",
          imageSize: "wide",
        },
        {
          id: "workflow",
          heading: "Workflow",
          paragraphs: [
            "The workflow, in fact, is the main focus of Boba AI. Workflows tend to be overwhelming and confusing at start and gets even harder to maintain as it grows or expands. so i used Boba AI to simplify the process.",
            "Boba AI makes users focus on productivity and results rather than dealing with workflow management problems or manually building one from scratch.",
          ],
          imageUrl: "/assets/boba-workflow.png?v=2",
          imageAlt: "Boba AI - Workflow Screen",
          imageSize: "wide",
        },
        {
          id: "integrations",
          heading: "Integrations",
          paragraphs: [
            "Limited integration mean user can’t use tools they need for their workflow which causes real frustration and stalls productivity before a real workflow can even get started. Integrations are what bridge the gap between tools that people use and the workflows they are trying to build.",
            "But with Boba AI, users get access to a broad library of apps and software crucial for building their workflow and boosting productivity, rather than being limited to a handful of tools. And if a tool isn’t available, users can submit a request for it and will get reviewed. Each request get reviewed before getting published, that way we keep the library reliable and build trust.",
          ],
          imageUrl: "/assets/boba-integrations.png?v=2",
          imageAlt: "Boba AI - Integrations Screen",
          imageSize: "wide",
        },
        {
          id: "collaboration",
          heading: "Collaboration",
          paragraphs: [
            "Workflows are rarely built alone, so Boba Ai lets multiple people and teams work together to build large and complex workflows. Each person in a team has the opportunity to add a comment on the canvas to pass information to other people in the team instead of switching to other communication tools and coming back.",
          ],
          imageUrl: "/assets/boba-collaboration.png?v=2",
          imageAlt: "Boba AI - Collaboration Screen",
          imageSize: "wide",
        },
        {
          id: "final-thoughts",
          heading: "Final Thoughts",
          paragraphs: [
            "This project aim was to show the possibilities of how AI can make automation workflow feel powerful, reliable and productive without sacrificing the trust for you to lend AI the access to sensitive information and tools such as Stripe, Gmail and so on. The onboarding, permission access, node editing and collaboration features for this project was to help users know that they can let AI handle all the technical troubles but still be able to see every action and make changes so that they don’t feel like they have lost control.",
            "Thank you for your time of reading my case study. If there was an opportunity to build Boba AI, i wouldn’t hesitate build it as a real and live product since we are solving real world problems.",
          ],
        },
      ],
    },
  },
  {
    slug: "metis",
    title: "Metis",
    subtitle: "Stock App",
    category: "project",
    status: "published",
    coverImage: "/assets/PR-2.png",
    coverHeight: 496,
    hasCaseStudy: false,
    sortOrder: 2,
    caseStudy: null,
  },
  {
    slug: "lux",
    title: "Lux",
    subtitle: "studio. GenAI",
    category: "project",
    status: "published",
    coverImage: "/assets/PR-3.png",
    coverHeight: 496,
    hasCaseStudy: false,
    sortOrder: 3,
    caseStudy: null,
  },
  {
    slug: "arc-ai",
    title: "Arc",
    subtitle: "Build apps and websites with Ai",
    category: "exploration",
    status: "published",
    coverImage: "/assets/ex/ex-1.png",
    coverHeight: 382,
    hasCaseStudy: false,
    sortOrder: 1,
    caseStudy: null,
  },
  {
    slug: "northline",
    title: "Northline",
    subtitle: "Architecture studio",
    category: "exploration",
    status: "published",
    coverImage: "/assets/ex/ex-2.png",
    coverHeight: 382,
    hasCaseStudy: false,
    sortOrder: 2,
    caseStudy: null,
  },
  {
    slug: "e-commerce-app",
    title: "E-commerce app",
    subtitle: "",
    category: "exploration",
    status: "published",
    coverImage: "/assets/ex/ex-3.png",
    coverHeight: 382,
    hasCaseStudy: false,
    sortOrder: 3,
    caseStudy: null,
  },
  {
    slug: "recent-design-nav",
    title: "Redesigned nav bar for recent.design on mobile",
    subtitle: "",
    category: "exploration",
    status: "published",
    coverImage: "/assets/ex/ex-4.png",
    coverHeight: 382,
    hasCaseStudy: false,
    sortOrder: 4,
    caseStudy: null,
  },
];

async function main() {
  console.log("Creating portfolio_items table if needed...");
  await sql`
    CREATE TABLE IF NOT EXISTS portfolio_items (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL CHECK (category IN ('project', 'exploration')),
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'in_progress')),
      cover_image TEXT NOT NULL,
      cover_height INTEGER NOT NULL DEFAULT 496,
      has_case_study BOOLEAN NOT NULL DEFAULT FALSE,
      case_study JSONB,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  let inserted = 0;
  for (const item of SEED_ITEMS) {
    const res = await sql`
      INSERT INTO portfolio_items (
        slug,
        title,
        subtitle,
        category,
        status,
        cover_image,
        cover_height,
        has_case_study,
        case_study,
        sort_order
      )
      VALUES (
        ${item.slug},
        ${item.title},
        ${item.subtitle},
        ${item.category},
        ${item.status},
        ${item.coverImage},
        ${item.coverHeight},
        ${item.hasCaseStudy},
        ${item.caseStudy ? JSON.stringify(item.caseStudy) : null}::jsonb,
        ${item.sortOrder}
      )
      ON CONFLICT (slug) DO NOTHING
      RETURNING slug;
    `;
    if (res.length > 0) {
      inserted++;
      console.log(`  + Inserted: ${item.title} (${item.slug})`);
    } else {
      console.log(`  = Exists:   ${item.title} (${item.slug})`);
    }
  }

  console.log(`Done. Inserted ${inserted}/${SEED_ITEMS.length} items into Neon.`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
