/**
 * Plain-English names for every issue the app can produce, so the top issues are always speakable.
 *
 * Sources (checked 2026-12-09):
 *  - live:    the 63 rules registered by register_all_seo_categories() in
 *             python_workers/scraper/workers/seo/page_analysis/rules (the On-Page / site audit)
 *  - stored:  codes still in seo_page_issues from rules since removed or renamed (older scans still show them)
 *  - legacy:  extra keys in CANONICAL_ISSUE_TITLES (odito_backend/src/config/issueMetadata.js)
 *  - the 10 Technical page checks (odito_backend/src/modules/app_user/service/technicalChecks.service.js)
 *
 * say   = the fix, said as an instruction ("Where to start this week: add descriptions to images, …")
 * label = on-screen card text, short
 * A code missing here falls back to the app's own title on screen and is NOT spoken; the generator warns.
 */

export interface IssueName { say: string; label: string; source: "live" | "stored" | "legacy" }

const L = (say: string, label: string): IssueName => ({ say, label, source: "live" });
const ST = (say: string, label: string): IssueName => ({ say, label, source: "stored" });
const LG = (say: string, label: string): IssueName => ({ say, label, source: "legacy" });

export const ISSUE_NAMES: Record<string, IssueName> = {
  // ── Content ──
  title_missing: L("add a title to every page", "Pages missing a title"),
  title_too_short: L("lengthen short page titles", "Page titles too short"),
  title_too_long: L("shorten long page titles", "Page titles too long"),
  multiple_title_tags: L("keep one title per page", "More than one title tag"),
  meta_description_missing: L("add page descriptions", "Missing page descriptions"),
  meta_description_too_short: L("lengthen short page descriptions", "Page descriptions too short"),
  meta_description_too_long: L("shorten long page descriptions", "Page descriptions too long"),
  multiple_meta_descriptions: L("keep one description per page", "More than one description"),
  h1_missing: L("add a main heading to every page", "Pages without a main heading"),
  multiple_h1_tags: L("use one main heading per page", "More than one main heading"),
  heading_hierarchy_skipped: L("put headings in order, without skipping levels", "Headings skip a level"),
  keyword_not_in_h1: L("put each page's main topic in its heading", "Topic missing from heading"),
  thin_content: L("add more useful text to thin pages", "Pages with too little text"),
  duplicate_content: L("make near-copy pages different", "Duplicate pages"),

  // ── Images ──
  images_missing_alt_text: L("add descriptions to images", "Images without descriptions"),
  broken_images: L("fix images that don't load", "Broken images"),
  image_file_size: L("compress large images", "Large image files"),

  // ── Links ──
  broken_links: ST("fix links that lead nowhere", "Broken links on your pages"),
  links_to_redirecting_urls: L("point links straight at the final page", "Links via redirects"),
  rel_nofollow_internal: L("let Google follow your own internal links", "Internal links set to nofollow"),
  orphan_pages: L("link to pages nothing else links to", "Pages with no links to them"),
  click_depth: L("bring deep pages closer to the homepage", "Pages buried too deep"),
  anchor_text_optimization: L("use clearer words on internal links", "Vague internal link text"),
  anchor_text_diversity: L("vary the words used on internal links", "Repetitive link text"),

  // ── Internal pages / URLs ──
  "4xx_error_pages": L("fix pages that show an error", "Pages returning errors"),
  "5xx_server_error": L("fix pages your server fails to load", "Server errors"),
  timeout_errors: L("fix pages that time out", "Pages timing out"),
  custom_404_page: L("add a helpful page-not-found page", "No custom 404 page"),
  mixed_http_https: L("load every file over a secure connection", "Insecure files on HTTPS pages"),
  double_slash_urls: L("remove double slashes from web addresses", "Double slashes in URLs"),
  long_urls: ST("shorten very long web addresses", "Very long URLs"),
  non_seo_friendly_urls: L("use clean, readable web addresses", "Messy URLs"),
  navigation_visibility: L("add a visible menu to every page", "No visible menu"),
  faq_schema: L("mark up your FAQ sections for Google", "FAQ without markup"),
  schema_markup: L("add structured data to pages that have none", "No structured data"),

  // ── Crawlability / redirects ──
  canonical_tag_errors: L("fix canonical tags", "Canonical tag problems"),
  https_not_enforced: L("send every visitor to the secure version of the site", "HTTPS not enforced"),
  robots_txt_blocking: L("stop your robots file blocking important pages", "Robots file blocks pages"),
  noindex_on_admin_pages: L("keep admin pages out of Google", "Admin pages indexable"),
  googlebot_js_rendering_blocked: L("let Google load your site's scripts", "Google can't load scripts"),
  redirect_chains: L("cut redirect chains to one step", "Redirect chains"),
  redirect_chains_crawlability: L("cut redirect chains to one step", "Redirect chains"),
  redirect_loop: L("fix pages that redirect in a loop", "Redirect loops"),
  meta_refresh: L("replace timed page refreshes with proper redirects", "Meta refresh redirects"),

  // ── Schema ──
  organization_schema: L("add your business details for Google", "Business details markup"),
  sameas_array: L("link your social profiles for Google", "Social profiles not linked"),
  logo_url_returns_200: L("fix the logo link in your business details", "Logo link broken"),
  breadcrumblist_schema: L("add page trails for Google", "No breadcrumb markup"),
  article_schema: L("mark up your articles for Google", "Article markup missing"),
  product_schema: L("mark up your products for Google", "Product markup missing"),
  aggregate_rating_schema: L("mark up your ratings for Google", "Ratings markup missing"),
  deprecated_schema_types: L("replace outdated markup types", "Outdated markup"),
  invalid_schema_type: L("use the right markup type for each page", "Wrong markup type"),
  schema_type_conflict: L("remove conflicting markup types", "Conflicting markup"),
  duplicate_schema_formats: L("keep one markup format per page", "Duplicate markup"),

  // ── EEAT ──
  author_name_bio: L("add author names and short bios", "Author bio missing"),
  author_photo: L("add a real photo to author boxes", "No author photo"),
  person_schema_linked: L("complete the author details for Google", "Author markup incomplete"),
  privacy_terms_pages: L("link your privacy and terms pages", "Privacy or terms link missing"),

  // ── Accessibility ──
  form_labels: L("label every form field", "Form fields without labels"),
  keyboard_accessibility: L("show where the keyboard is on the page", "No keyboard focus outline"),
  focus_indicators: L("stop hiding the keyboard focus outline", "Focus outline removed"),
  page_language: L("set the page language", "Page language not set"),
  video_captions: L("add captions to videos", "Videos without captions"),
  tap_target_size: L("make buttons and links easier to tap", "Tap targets too small"),

  // ── Stored by older scans (rules since removed or renamed) ──
  META_DESCRIPTION_MISSING: ST("add page descriptions", "Missing page descriptions"),
  TITLE_MISSING: ST("add a title to every page", "Pages missing a title"),
  alt_text_accessibility: ST("add descriptions to images", "Images without descriptions"),
  "missing-alt-text": ST("add descriptions to images", "Images without descriptions"),
  content_freshness: ST("show when pages were last updated", "No visible date"),
  form_labels_missing: ST("label every form field", "Form fields without labels"),
  keyword_not_in_title: ST("put each page's main topic in its title", "Topic missing from title"),
  noindex_key_pages: ST("let Google index your key pages", "Key pages hidden from Google"),
  text_contrast: ST("make text easier to read against its background", "Low text contrast"),
  title_pixel_length: ST("shorten titles that get cut off in Google", "Titles cut off in Google"),

  // ── Legacy titles (backend map only) ──
  author_info_missing: LG("add author names and short bios", "Author details missing"),
  canonical_missing: LG("add a canonical tag", "Canonical tag missing"),
  canonical_mismatch: LG("fix canonical tags that point elsewhere", "Canonical tag mismatch"),
  content_too_short: LG("add more useful text to thin pages", "Pages with too little text"),
  internal_links_none: LG("link to your other pages", "No internal links"),
  external_links_none: LG("link to useful outside sources", "No outside links"),
  nofollow_all_links: LG("let Google follow your links", "All links nofollow"),
  keyboard_navigation: LG("make the site usable with a keyboard", "Keyboard navigation issues"),
  mixed_content: LG("load every file over a secure connection", "Insecure files on HTTPS pages"),
  multiple_h1: LG("use one main heading per page", "More than one main heading"),
  publication_date_missing: LG("show when articles were published", "No publish date"),
  redirect_chain: LG("cut redirect chains to one step", "Redirect chains"),
  schema_missing: LG("add structured data to pages that have none", "No structured data"),
  schema_invalid: LG("fix broken structured data", "Invalid structured data"),
  structured_data_missing: LG("add structured data to pages that have none", "No structured data"),
  social_tags_missing: LG("add social sharing tags", "Social tags missing"),
  og_tags_missing: LG("add social sharing tags", "Social sharing tags missing"),
  og_tags_incomplete: LG("complete your social sharing tags", "Social tags incomplete"),
  twitter_card_missing: LG("add social sharing tags", "Social card tags missing"),
  twitter_card_tags_missing: LG("add social sharing tags", "Social card tags missing"),
  images_not_webp_format: LG("save images in a modern format", "Images in old formats"),
  images_missing_dimensions: LG("give images a fixed size", "Images without a size"),
  images_without_lazy_loading: LG("load lower images only when needed", "Images not lazy-loaded"),

  // ── Defined in the Python rules but not registered today (switched off) ──
  about_page: LG("add an About page", "No About page"),
  firsthand_experience: LG("show first-hand experience in your content", "No first-hand experience"),
  image_alt_text_quality: LG("make image descriptions more specific", "Weak image descriptions"),
  low_code_to_html_ratio: LG("trim heavy page code", "Too much code, little text"),
  meta_description_ctr: LG("make page descriptions more inviting", "Descriptions not inviting"),
};

/** Same code, any spelling the app has used ("TITLE_MISSING", "missing-alt-text"). */
export function issueName(code: string): IssueName | null {
  return ISSUE_NAMES[code] ?? ISSUE_NAMES[code.toLowerCase()] ?? ISSUE_NAMES[code.toLowerCase().replace(/-/g, "_")] ?? null;
}

/** The 10 Technical page checks. `fail` reads after "…": e.g. "missing security headers". `server` = a server
 *  setting (developer/hosting change), not a page edit; the script only says "server setting" when this is true. */
export interface TechName { label: string; fail: string; server: boolean }
export const TECH_NAMES: Record<string, TechName> = {
  ssl_certificate: { label: "Security certificate", fail: "an invalid security certificate", server: true },
  security_headers: { label: "Security headers", fail: "missing security headers", server: true },
  canonical_tags: { label: "Canonical tags", fail: "missing canonical tags", server: false },
  robots_txt: { label: "Robots file", fail: "a robots file problem", server: true },
  noindex_tags: { label: "Pages hidden from Google", fail: "key pages hidden from Google", server: false },
  h1_tags: { label: "Main headings", fail: "pages with no main heading or more than one", server: false },
  structured_data: { label: "Structured data", fail: "missing structured data", server: false },
  mobile_friendliness: { label: "Phone-friendly layout", fail: "a layout that isn't phone-friendly", server: false },
  xml_sitemap: { label: "Sitemap", fail: "a sitemap Google can't read", server: true },
  og_social_tags: { label: "Social sharing tags", fail: "missing social sharing tags", server: false },
};
