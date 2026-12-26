import type { MetadataRoute } from "next"
import { getAllSurahs } from "@/lib/quran/surahs"
import { scholars } from "@/config/scholars"
import { getCollections } from "@/lib/hadith/translations"
import { getAllArticleMeta } from "@/lib/knowledge/articles"
import { KNOWLEDGE_CATEGORY_IDS } from "@/lib/knowledge/categories"
import { siteConfig } from "@/config/site"

export const dynamic = "force-static"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "monthly", priority: 1.0 },
    { url: `${baseUrl}/quran`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/hadith`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/knowledge-base`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/videos`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/prayer`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/duas`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/khatmah`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/puzzle`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/names`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/tasbih`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/live`, lastModified: new Date(), changeFrequency: "daily", priority: 0.5 },
    { url: `${baseUrl}/search`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
  ]

  const surahs = getAllSurahs()
  const surahRoutes: MetadataRoute.Sitemap = surahs.map((s) => ({
    url: `${baseUrl}/quran/${s.number}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }))

  // Every collection's landing page and every book page — all seven
  // collections are prerendered by the same dynamic route, so all of them
  // belong in the sitemap.
  const hadithRoutes: MetadataRoute.Sitemap = []

  for (const collection of getCollections()) {
    hadithRoutes.push({
      url: `${baseUrl}/hadith/${collection.id}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })

    for (const bookId of Object.keys(collection.books)) {
      hadithRoutes.push({
        url: `${baseUrl}/hadith/${collection.id}/${bookId}`,
        lastModified: new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })
    }
  }

  const scholarRoutes: MetadataRoute.Sitemap = scholars.map((s) => ({
    url: `${baseUrl}/videos/${s.id}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }))

  const knowledgeCategoryRoutes: MetadataRoute.Sitemap = KNOWLEDGE_CATEGORY_IDS.map((c) => ({
    url: `${baseUrl}/knowledge-base/${c}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }))

  const knowledgeArticleRoutes: MetadataRoute.Sitemap = getAllArticleMeta().map((a) => ({
    url: `${baseUrl}/knowledge-base/${a.category}/${a.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }))

  return [
    ...staticRoutes,
    ...surahRoutes,
    ...hadithRoutes,
    ...scholarRoutes,
    ...knowledgeCategoryRoutes,
    ...knowledgeArticleRoutes,
  ]
}
