# CryptoC Workflow Diagrams

This document shows how data moves through your app, using separate flowcharts for:
- Table data
- Favorites
- Export data
- Search
- API call path (step-by-step request lifecycle)

## 0) Quick Summary + One-Page Drawing

### System summary (short)

- Table: fetch current page by currency, map response, render rows, auto-refresh every 30s.
- Favorites: save IDs in localStorage, merge with live off-page fetch-by-ids data, render cards and star states.
- Export: choose all data or favorites, fetch matching records, convert to CSV, trigger file download.
- Search: fetch full configured dataset, filter by name/symbol, swap table source to search results.
- API: frontend calls /api/crypto, backend checks Redis stable-bucket cache, falls back to CoinMarketCap on miss.

### Master drawing (compact path view)

```text
[UI state: currency/page/search/favorites]
          |
          v
    [Frontend request builder]
          |
          v
         [/api/crypto]
          |
          v
      [Redis cache check]
         /            \
        v              v
 [Cache hit: return]   [Cache miss: call CoinMarketCap]
        \              /
         v            v
     [Response mapped to UI model]
          |
          v
  +---------------+----------------+----------------+
  |               |                |                |
  v               v                v                v
[Table]     [Favorites merge]    [Search view]    [Export CSV]
```

---

## 1) Table Data Workflow

<div class="mermaid">
flowchart TD
    A[Nav initializes state: currency and currentPage] --> B[Table receives currency and currentPage]
    B --> C[useCryptoData currency/currentPage]
    C --> D[Compute start from page and ITEMS_PER_PAGE]
    D --> E[GET /api/crypto with start/limit/convert]
    E --> F[api/crypto.js handler]
    F --> G{Redis cache hit?}
    G -- Yes --> H[Return cached snapshot]
    G -- No --> I[Fetch CoinMarketCap listings/latest]
    I --> J[Store response in Redis with stable bucket TTL]
    J --> K[Return API response]
    H --> L[useCryptoData maps response to UI row shape]
    K --> L
    L --> M[Set cryptoData state]
    M --> N[tableRows source selected]
    N --> O[Render rows in crypto-table]
    O --> P[Every 30s auto-refresh updates table]
</div>

Key file anchors:
- src/App.jsx:11, 12, 13, 75, 95, 401, 532, 546
- src/Api.jsx:14, 32, 35, 97, 116
- api/crypto.js:38, 55, 72, 84, 135, 149, 190

---

## 2) Favorites Workflow

<div class="mermaid">
flowchart TD
    A[Table mounts] --> B[Load favorites from localStorage cryptoFavorites]
    B --> C[User clicks star or remove button]
    C --> D[toggleFavorite add/remove]
    D --> E{Already favorite?}
    E -- Yes --> F[Remove from favorites]
    E -- No --> G{favorites < 25?}
    G -- No --> H[Show max-25 alert]
    G -- Yes --> I[Add crypto to favorites]
    F --> J[Update favorites state]
    I --> J
    J --> K[Persist favorites to localStorage]

    J --> L[Build favoriteIds list]
    L --> M[Compute offPageFavoriteIds]
    M --> N[useFavoritesData fetch by ids for off-page only]
    N --> O[GET /api/crypto?ids=...&convert=...]
    O --> P[Backend cache/CMC path]
    P --> Q[Return quotes/latest data]

    J --> R[Merge displayFavorites: table row OR live off-page OR saved fallback]
    Q --> R
    R --> S[Render favorites cards]
    R --> T[Use merged data for modal selection by id]
</div>

Key file anchors:
- src/App.jsx:77, 102, 103, 107, 115, 221, 287, 298, 462, 479, 554
- src/Api.jsx:126, 148
- api/crypto.js:55, 72, 135, 190

---

## 3) Export Data Workflow

<div class="mermaid">
flowchart TD
    A[User clicks Export Data in navbar] --> B[Export modal opens]
    B --> C[Load favorites count from localStorage]
    C --> D[User selects export type]
    D --> E{all-favorites or all-data}

    E -- all-favorites --> F[Read favorite ids from localStorage]
    F --> G{Any favorites?}
    G -- No --> H[Alert no favorites and stop]
    G -- Yes --> I[GET /api/crypto with ids and convert]

    E -- all-data --> J[GET /api/crypto with start=1 limit=TOTAL_ITEMS convert]

    I --> K[Normalize response to export fields]
    J --> K
    K --> L[Format price/marketCap strings]
    L --> M[Convert array to CSV]
    M --> N[Build filename with currency/type/date/time]
    N --> O[Create Blob and trigger download]
    O --> P[Close modal]
</div>

Key file anchors:
- src/App.jsx:34, 45
- src/Export_Data.jsx:7, 13, 36, 85, 91, 107, 126, 152, 153, 162
- Controllers/constants.js:2, 3, 4

---

## 4) Search Workflow

<div class="mermaid">
flowchart TD
    A[User types in search input] --> B[Press Enter or click Search]
    B --> C[handleSearch]
    C --> D[Trim and lowercase query]
    D --> E{Query empty?}
    E -- Yes --> F[Clear activeSearchQuery and searchResults]
    E -- No --> G[Set isSearching true]
    G --> H[GET /api/crypto start=1 limit=TOTAL_ITEMS convert]
    H --> I[Receive full dataset]
    I --> J[Filter by name includes query OR symbol includes query]
    J --> K[Map filtered coins to table row shape]
    K --> L[Set activeSearchQuery and searchResults]
    L --> M[tableRows = searchResults]
    M --> N[Render filtered rows and result count]

    O[User clicks Clear] --> P[Reset searchQuery activeSearchQuery searchResults]
    P --> Q[tableRows falls back to cryptoData current page]
</div>

Key file anchors:
- src/App.jsx:87, 88, 89, 340, 352, 385, 386, 395, 401, 428, 433, 446
- Controllers/constants.js:4

---

## 5) API Call Path (Step-by-Step)

### 5.1 Frontend to Backend to Upstream

<div class="mermaid">
flowchart TD
    A[Frontend builds request params]
    B[Call /api/crypto via fetch or axios]
    C[api/crypto.js receives req.query]
    D[Detect mode: ids quotes or paginated listings]
    E[Compute stable snapshot bucket and cacheKey]
    F[Try Redis GET cacheKey]
    G{Cache hit?}
    H[Return cached JSON with headers]
    I[Try short lock to avoid stampede]
    J{Lock acquired?}
    K[If not, wait briefly and retry Redis read]
    L{Cached appears while waiting?}
    M[Return waiting cached JSON]
    N[Call CoinMarketCap API]
    O[quotes/latest if ids mode]
    P[listings/latest if page mode]
    Q[Write response to Redis with TTL]
    R[Release lock key]
    S[Return fresh JSON]

    A --> B --> C --> D --> E --> F --> G
    G -- Yes --> H
    G -- No --> I --> J
    J -- No --> K --> L
    L -- Yes --> M
    L -- No --> N
    J -- Yes --> N
    N --> O --> Q
    N --> P --> Q
    Q --> R --> S
</div>

### 5.2 Backend response used by UI

<div class="mermaid">
flowchart TD
    A[Frontend receives response.data]
    B[Map fields into UI model]
    C[setData in hook state]
    D[Table/Favorites/Search/Export consume mapped objects]

    A --> B --> C --> D
</div>

---

## 6) Concrete Request Examples

- Table page request:
  - /api/crypto?start=1&limit=25&convert=USD
- Favorites live refresh by ids:
  - /api/crypto?ids=1,1027,5426&convert=USD
- Search full fetch:
  - /api/crypto?start=1&limit=750&convert=USD
- Export all data:
  - /api/crypto?start=1&limit=750&convert=USD
- Export favorites:
  - /api/crypto?ids=1,1027,5426&convert=USD

---

## 7) Notes

- TOTAL_ITEMS is derived from TOTAL_PAGES * ITEMS_PER_PAGE, so full-data operations use your defined cap.
- The backend uses stable-bucket caching to keep near-simultaneous users aligned on the same snapshot window.
- Favorites are persisted in browser localStorage and merged with live data so off-page favorites still update.

---

## 8) Mini Drawings (Fast Review)

### 8.1 Table mini flow

```text
[Currency + Page]
  |
  v
[useCryptoData]
  |
  v
[/api/crypto?start&limit&convert]
  |
  v
[Map response -> row model]
  |
  v
[Render table rows]
```

### 8.2 Favorites mini flow

```text
[Star click]
  |
  v
[toggleFavorite add/remove]
  |
  v
[Save cryptoFavorites in localStorage]
  |
  v
[Fetch off-page favorites by ids]
  |
  v
[Merge table data + live data + fallback]
  |
  v
[Render favorites cards]
```

### 8.3 Export mini flow

```text
[Open export modal]
  |
  v
[Choose: all-data or all-favorites]
  |
  v
[Fetch matching data from /api/crypto]
  |
  v
[Format export rows]
  |
  v
[Convert to CSV]
  |
  v
[Download file]
```

### 8.4 Search mini flow

```text
[Search input + Enter/Search click]
        |
        v
[Fetch full dataset /api/crypto limit=TOTAL_ITEMS]
        |
        v
[Filter by name OR symbol]
        |
        v
[Set active search results]
        |
        v
[Table shows filtered rows]
```

### 8.5 API call mini flow

```text
[Frontend request]
  |
  v
[/api/crypto handler]
  |
  v
[Redis cache lookup]
   /                      \
  v                        v
[Hit]                    [Miss]
  |                        |
  v                        v
[Return cached data]   [Call CoinMarketCap]
    |                        |
    |                        v
    |                 [Write Redis cache]
    |                        |
    |                        v
    +------------> [Return fresh data]
                  |
                  v
            [Frontend maps API fields]
                  |
                  v
      [Display in Table / Favorites / Search / Export]
```
