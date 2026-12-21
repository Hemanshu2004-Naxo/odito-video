# Plain-English issue names

Generated from `script/issueNames.ts` (the source of truth) on 2026-12-09. Every issue code the app can produce has a spoken name (**Say**, used in "Where to start this week: …") and a short on-screen card label (**Label**, 30 characters or fewer). A code missing from this list is shown on screen with the app's own title and is never spoken; the generator warns about it.

**103 issue codes named.**
Sources: the 65 live rules registered for the On-Page audit; codes still stored from older scans; extra keys in the backend title map; Python rules that exist but are switched off today.


## Content

| Code | Say | Label |
|---|---|---|
| `title_missing` | add a title to every page | Pages missing a title |
| `title_too_short` | lengthen short page titles | Page titles too short |
| `title_too_long` | shorten long page titles | Page titles too long |
| `multiple_title_tags` | keep one title per page | More than one title tag |
| `meta_description_missing` | add page descriptions | Missing page descriptions |
| `meta_description_too_short` | lengthen short page descriptions | Page descriptions too short |
| `meta_description_too_long` | shorten long page descriptions | Page descriptions too long |
| `multiple_meta_descriptions` | keep one description per page | More than one description |
| `h1_missing` | add a main heading to every page | Pages without a main heading |
| `multiple_h1_tags` | use one main heading per page | More than one main heading |
| `heading_hierarchy_skipped` | put headings in order, without skipping levels | Headings skip a level |
| `keyword_not_in_h1` | put each page's main topic in its heading | Topic missing from heading |
| `thin_content` | add more useful text to thin pages | Pages with too little text |
| `duplicate_content` | make near-copy pages different | Duplicate pages |

## Images

| Code | Say | Label |
|---|---|---|
| `images_missing_alt_text` | add descriptions to images | Images without descriptions |
| `broken_images` | fix images that don't load | Broken images |
| `image_file_size` | compress large images | Large image files |

## Links

| Code | Say | Label |
|---|---|---|
| `broken_links` | fix links that lead nowhere | Broken links on your pages |
| `links_to_redirecting_urls` | point links straight at the final page | Links via redirects |
| `rel_nofollow_internal` | let Google follow your own internal links | Internal links set to nofollow |
| `orphan_pages` | link to pages nothing else links to | Pages with no links to them |
| `click_depth` | bring deep pages closer to the homepage | Pages buried too deep |
| `anchor_text_optimization` | use clearer words on internal links | Vague internal link text |
| `anchor_text_diversity` | vary the words used on internal links | Repetitive link text |

## Internal pages / URLs

| Code | Say | Label |
|---|---|---|
| `4xx_error_pages` | fix pages that show an error | Pages returning errors |
| `5xx_server_error` | fix pages your server fails to load | Server errors |
| `timeout_errors` | fix pages that time out | Pages timing out |
| `custom_404_page` | add a helpful page-not-found page | No custom 404 page |
| `mixed_http_https` | load every file over a secure connection | Insecure files on HTTPS pages |
| `double_slash_urls` | remove double slashes from web addresses | Double slashes in URLs |
| `long_urls` | shorten very long web addresses | Very long URLs |
| `non_seo_friendly_urls` | use clean, readable web addresses | Messy URLs |
| `navigation_visibility` | add a visible menu to every page | No visible menu |
| `faq_schema` | mark up your FAQ sections for Google | FAQ without markup |
| `schema_markup` | add structured data to pages that have none | No structured data |

## Crawlability / redirects

| Code | Say | Label |
|---|---|---|
| `canonical_tag_errors` | fix canonical tags | Canonical tag problems |
| `https_not_enforced` | send every visitor to the secure version of the site | HTTPS not enforced |
| `robots_txt_blocking` | stop your robots file blocking important pages | Robots file blocks pages |
| `noindex_on_admin_pages` | keep admin pages out of Google | Admin pages indexable |
| `googlebot_js_rendering_blocked` | let Google load your site's scripts | Google can't load scripts |
| `redirect_chains` | cut redirect chains to one step | Redirect chains |
| `redirect_chains_crawlability` | cut redirect chains to one step | Redirect chains |
| `redirect_loop` | fix pages that redirect in a loop | Redirect loops |
| `meta_refresh` | replace timed page refreshes with proper redirects | Meta refresh redirects |

## Schema

| Code | Say | Label |
|---|---|---|
| `organization_schema` | add your business details for Google | Business details markup |
| `sameas_array` | link your social profiles for Google | Social profiles not linked |
| `logo_url_returns_200` | fix the logo link in your business details | Logo link broken |
| `breadcrumblist_schema` | add page trails for Google | No breadcrumb markup |
| `article_schema` | mark up your articles for Google | Article markup missing |
| `product_schema` | mark up your products for Google | Product markup missing |
| `aggregate_rating_schema` | mark up your ratings for Google | Ratings markup missing |
| `deprecated_schema_types` | replace outdated markup types | Outdated markup |
| `invalid_schema_type` | use the right markup type for each page | Wrong markup type |
| `schema_type_conflict` | remove conflicting markup types | Conflicting markup |
| `duplicate_schema_formats` | keep one markup format per page | Duplicate markup |

## EEAT

| Code | Say | Label |
|---|---|---|
| `author_name_bio` | add author names and short bios | Author bio missing |
| `author_photo` | add a real photo to author boxes | No author photo |
| `person_schema_linked` | complete the author details for Google | Author markup incomplete |
| `privacy_terms_pages` | link your privacy and terms pages | Privacy or terms link missing |

## Accessibility

| Code | Say | Label |
|---|---|---|
| `form_labels` | label every form field | Form fields without labels |
| `keyboard_accessibility` | show where the keyboard is on the page | No keyboard focus outline |
| `focus_indicators` | stop hiding the keyboard focus outline | Focus outline removed |
| `page_language` | set the page language | Page language not set |
| `video_captions` | add captions to videos | Videos without captions |
| `tap_target_size` | make buttons and links easier to tap | Tap targets too small |

## Stored by older scans (rules since removed or renamed)

| Code | Say | Label |
|---|---|---|
| `META_DESCRIPTION_MISSING` | add page descriptions | Missing page descriptions |
| `TITLE_MISSING` | add a title to every page | Pages missing a title |
| `alt_text_accessibility` | add descriptions to images | Images without descriptions |
| `missing-alt-text` | add descriptions to images | Images without descriptions |
| `content_freshness` | show when pages were last updated | No visible date |
| `form_labels_missing` | label every form field | Form fields without labels |
| `keyword_not_in_title` | put each page's main topic in its title | Topic missing from title |
| `noindex_key_pages` | let Google index your key pages | Key pages hidden from Google |
| `text_contrast` | make text easier to read against its background | Low text contrast |
| `title_pixel_length` | shorten titles that get cut off in Google | Titles cut off in Google |

## Legacy titles (backend map only)

| Code | Say | Label |
|---|---|---|
| `author_info_missing` | add author names and short bios | Author details missing |
| `canonical_missing` | add a canonical tag | Canonical tag missing |
| `canonical_mismatch` | fix canonical tags that point elsewhere | Canonical tag mismatch |
| `content_too_short` | add more useful text to thin pages | Pages with too little text |
| `internal_links_none` | link to your other pages | No internal links |
| `external_links_none` | link to useful outside sources | No outside links |
| `nofollow_all_links` | let Google follow your links | All links nofollow |
| `keyboard_navigation` | make the site usable with a keyboard | Keyboard navigation issues |
| `mixed_content` | load every file over a secure connection | Insecure files on HTTPS pages |
| `multiple_h1` | use one main heading per page | More than one main heading |
| `publication_date_missing` | show when articles were published | No publish date |
| `redirect_chain` | cut redirect chains to one step | Redirect chains |
| `schema_missing` | add structured data to pages that have none | No structured data |
| `schema_invalid` | fix broken structured data | Invalid structured data |
| `structured_data_missing` | add structured data to pages that have none | No structured data |
| `social_tags_missing` | add social sharing tags | Social tags missing |
| `og_tags_missing` | add social sharing tags | Social sharing tags missing |
| `og_tags_incomplete` | complete your social sharing tags | Social tags incomplete |
| `twitter_card_missing` | add social sharing tags | Social card tags missing |
| `twitter_card_tags_missing` | add social sharing tags | Social card tags missing |
| `images_not_webp_format` | save images in a modern format | Images in old formats |
| `images_missing_dimensions` | give images a fixed size | Images without a size |
| `images_without_lazy_loading` | load lower images only when needed | Images not lazy-loaded |

## Defined in the Python rules but not registered today (switched off)

| Code | Say | Label |
|---|---|---|
| `about_page` | add an About page | No About page |
| `firsthand_experience` | show first-hand experience in your content | No first-hand experience |
| `image_alt_text_quality` | make image descriptions more specific | Weak image descriptions |
| `low_code_to_html_ratio` | trim heavy page code | Too much code, little text |
| `meta_description_ctr` | make page descriptions more inviting | Descriptions not inviting |

## Technical page checks (the 10 fixed checks)

"Server setting" is said only for checks marked yes. Lines name the actual failing checks and their page counts.

| Check | Label | Said as | Server setting |
|---|---|---|---|
| `ssl_certificate` | Security certificate | an invalid security certificate | yes |
| `security_headers` | Security headers | missing security headers | yes |
| `canonical_tags` | Canonical tags | missing canonical tags | no |
| `robots_txt` | Robots file | a robots file problem | yes |
| `noindex_tags` | Pages hidden from Google | key pages hidden from Google | no |
| `h1_tags` | Main headings | pages with no main heading or more than one | no |
| `structured_data` | Structured data | missing structured data | no |
| `mobile_friendliness` | Phone-friendly layout | a layout that isn't phone-friendly | no |
| `xml_sitemap` | Sitemap | a sitemap Google can't read | yes |
| `og_social_tags` | Social sharing tags | missing social sharing tags | no |
