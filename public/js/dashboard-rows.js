"use strict";

/*
|--------------------------------------------------------------------------
| Dashboard Rows
|--------------------------------------------------------------------------
|
| Each dashboard section is one row of team cards that scrolls sideways
| (swipe on phones, the arrows anywhere). The page renders the first 16;
| when you get near the end of a row, the next 24 are fetched from
| /dashboard/sections/{section}?offset=N and added to it. Without this
| script the rows still scroll, with their first 16.
|
*/

// Start loading when less than this much of a screen-width is left to
// scroll (enough that the next teams are usually in before you get there).
const LOAD_AHEAD_WIDTHS = 0.75;

function setUpDashboardRow(row) {
  const section = row.closest(".dashboard-section");
  const arrows = section?.querySelector("[data-dashboard-row-arrows]");
  const previous = arrows?.querySelector('[data-dashboard-row-scroll="-1"]');
  const next = arrows?.querySelector('[data-dashboard-row-scroll="1"]');

  let hasMore = row.dataset.hasMore === "1";
  let loading = false;
  // After a failed request, wait for an arrow click before trying again,
  // so scrolling doesn't send a request on every frame.
  let paused = false;

  // A few pixels of slack: snapping can stop just short of either edge.
  const EDGE = 4;
  const remaining = () => row.scrollWidth - row.scrollLeft - row.clientWidth;
  const atStart = () => row.scrollLeft <= EDGE;
  const atEnd = () => remaining() <= EDGE;

  function updateArrows() {
    if (!previous || !next) {
      return;
    }

    previous.disabled = atStart();
    next.disabled = atEnd() && !hasMore;
  }

  async function loadMore() {
    if (loading || !hasMore || paused) {
      return;
    }

    loading = true;

    const placeholder = document.createElement("li");
    placeholder.className = "dashboard-row-loading";
    placeholder.textContent = "Loading more teams…";
    row.append(placeholder);
    updateArrows();

    const offset = row.querySelectorAll(":scope > .team-card").length;

    try {
      const response = await fetch(
        `/dashboard/sections/${encodeURIComponent(row.dataset.dashboardRow)}?offset=${offset}`,
        { headers: { Accept: "text/html" } },
      );

      // Signed out in another tab: the request was sent to the login page.
      if (response.redirected && new URL(response.url).pathname === "/login") {
        hasMore = false;
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const template = document.createElement("template");
      template.innerHTML = await response.text();

      // A team that moved between requests (e.g. it was just liked) could
      // come back twice; keep the first.
      const shown = new Set(
        [...row.querySelectorAll(".team-card-link")].map((link) => link.getAttribute("href")),
      );
      // (:scope doesn't work on a template's contents, so filter children.)
      const cards = [...template.content.children].filter(
        (card) =>
          card.classList.contains("team-card") &&
          !shown.has(card.querySelector(".team-card-link")?.getAttribute("href")),
      );

      placeholder.before(...cards);
      hasMore = response.headers.get("X-Has-More") === "1";

      window.BrymonTeamCardTypes?.renderIn(row);
    } catch (error) {
      paused = true;
      console.warn("Could not load more dashboard teams:", error);

      if (typeof showToast === "function") {
        showToast("Couldn't load more teams. Try the arrow again.", { type: "error" });
      }
    } finally {
      placeholder.remove();
      loading = false;
      updateArrows();
    }
  }

  function loadMoreIfNearEnd() {
    if (remaining() < row.clientWidth * LOAD_AHEAD_WIDTHS) {
      loadMore();
    }
  }

  function scrollByPage(direction) {
    // One row-width, less a little so the edge card stays in view.
    row.scrollBy({ left: direction * row.clientWidth * 0.9 });
  }

  previous?.addEventListener("click", () => scrollByPage(-1));

  next?.addEventListener("click", async () => {
    paused = false;

    if (atEnd() && hasMore) {
      await loadMore();
    }

    scrollByPage(1);
  });

  let frame = 0;

  row.addEventListener(
    "scroll",
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        updateArrows();
        loadMoreIfNearEnd();
      });
    },
    { passive: true },
  );

  window.addEventListener("resize", updateArrows, { passive: true });

  if (arrows) {
    arrows.hidden = false;
  }

  updateArrows();
}

document.querySelectorAll("[data-dashboard-row]").forEach(setUpDashboardRow);
