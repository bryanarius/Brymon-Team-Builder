"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const generationSelect = document.querySelector("#pokemon-generation");
  const typeSelect = document.querySelector("#pokemon-type");
  const sortSelect = document.querySelector("#pokemon-sort");
  const searchInput = document.querySelector("#pokemon-search");
  const resultsContainer = document.querySelector("#pokemon-search-results");
  const resultCount = document.querySelector("#pokemon-result-count");
  const clearFiltersButton = document.querySelector("#clear-pokemon-filters");
  const teamSlots = [...document.querySelectorAll(".team-slot")];
  const summaryTeamTypes = document.querySelector("#summary-team-types");
  const teamNameInput = document.querySelector("#name");
  const teamNotesInput = document.querySelector("#notes");
  const teamBuilderForm = document.querySelector("#team-builder-form");
  const saveTeamButton = document.querySelector("#save-team-button");
  const exportShowdownButton = document.querySelector(
    "#export-showdown-button",
  );
  const importShowdownButton = document.querySelector(
    "#import-showdown-button",
  );

  const importShowdownDialog = document.querySelector(
    "#import-showdown-dialog",
  );

  const showdownImportText = document.querySelector("#showdown-import-text");

  const confirmShowdownImport = document.querySelector(
    "#confirm-showdown-import",
  );

  const showdownImportError = document.querySelector("#showdown-import-error");

  const showdownImportErrorMessage = document.querySelector(
    "#showdown-import-error-message",
  );

  const reportShowdownImport = document.querySelector(
    "#report-showdown-import",
  );
  const selectedPokemonEmpty = document.querySelector(
    "#selected-pokemon-empty",
  );
  const selectedPokemonEditor = document.querySelector(
    "#selected-pokemon-editor",
  );

  const selectedPokemonImage = document.querySelector(
    "#selected-pokemon-image",
  );
  const selectedPokemonName = document.querySelector("#selected-pokemon-name");
  const selectedPokemonNumber = document.querySelector(
    "#selected-pokemon-number",
  );
  const selectedPokemonTypes = document.querySelector(
    "#selected-pokemon-types",
  );

  const selectedSlotInput = document.querySelector("#selected-slot");
  const selectedPokemonIdInput = document.querySelector("#selected-pokemon-id");

  const itemHint = document.querySelector("#pokemon-item-hint");
  const nicknameInput = document.querySelector("#pokemon-nickname");
  const abilitySelect = document.querySelector("#pokemon-ability");
  const natureSelect = document.querySelector("#pokemon-nature");

  const evInputs = {
    hp: document.querySelector("#pokemon-hp-ev"),
    attack: document.querySelector("#pokemon-attack-ev"),
    defense: document.querySelector("#pokemon-defense-ev"),
    specialAttack: document.querySelector("#pokemon-special-attack-ev"),
    specialDefense: document.querySelector("#pokemon-special-defense-ev"),
    speed: document.querySelector("#pokemon-speed-ev"),
  };

  const ivInputs = {
    hp: document.querySelector("#pokemon-hp-iv"),
    attack: document.querySelector("#pokemon-attack-iv"),
    defense: document.querySelector("#pokemon-defense-iv"),
    specialAttack: document.querySelector("#pokemon-special-attack-iv"),
    specialDefense: document.querySelector("#pokemon-special-defense-iv"),
    speed: document.querySelector("#pokemon-speed-iv"),
  };

  const evTotal = document.querySelector("#ev-total");
  const evTotalError = document.querySelector("#ev-total-error");
  const resetIvsButton = document.querySelector("#reset-ivs-button");
  const deletePokemonButton = document.querySelector("#delete-pokemon-button");

  const summaryPokemonCount = document.querySelector("#summary-pokemon-count");
  const defensiveChartContainer = document.querySelector(
    "#builder-defensive-chart",
  );
  const popularSetsContainer = document.querySelector("#popular-sets");
  const popularSetsFormatSelect = document.querySelector(
    "#popular-sets-format",
  );

  const teamState = {
    selectedSlot: null,

    slots: [null, null, null, null, null, null],
  };

  if (
    !searchInput ||
    !resultsContainer ||
    !resultCount ||
    !generationSelect ||
    !typeSelect ||
    !sortSelect
  ) {
    // team-builder.js is loaded on every page; bail unless we are on the
    // team builder itself.
    return;
  }

  const itemCombobox = createCombobox(
    document.querySelector("#pokemon-item")?.closest(".combobox"),
    {
      formatLabel: formatPokemonName,
      onChange: (value) => {
        const pokemon = getSelectedPokemon();

        if (pokemon) {
          pokemon.item = value;
          renderBuilderPopularSets();
        }
      },
    },
  );

  const moveComboboxes = [1, 2, 3, 4].map((moveNumber) => {
    const moveIndex = moveNumber - 1;

    return createCombobox(
      document.querySelector(`#pokemon-move-${moveNumber}`)?.closest(".combobox"),
      {
        formatLabel: formatPokemonName,
        // Only the Pokémon's own learnset (Mew's is the largest, ~375), so
        // list every move instead of cutting it off alphabetically.
        maxResults: Infinity,
        onChange: (value) => {
          const pokemon = getSelectedPokemon();

          if (pokemon) {
            pokemon.moves[moveIndex] = value;
            renderBuilderPopularSets();
          }
        },
      },
    );
  });

  const state = {
    pokemonList: [],
    detailCache: new Map(),
    generationCache: new Map(),
    itemList: [],
    natureList: [],
    searchTimeout: null,
    filterVersion: 0,
    usageStatsCache: new Map(),
    usageRequestVersion: 0,
  };

  const POPULAR_SETS_FORMAT_KEY = "brymon.popularSetsFormat";

  // Remember the player's format between visits (best effort: storage can
  // be unavailable, e.g. in private browsing).
  try {
    const savedFormat = localStorage.getItem(POPULAR_SETS_FORMAT_KEY);

    if (
      popularSetsFormatSelect &&
      [...popularSetsFormatSelect.options].some(
        (option) => option.value === savedFormat,
      )
    ) {
      popularSetsFormatSelect.value = savedFormat;
    }
  } catch {
    // Fall back to the default format.
  }

  popularSetsFormatSelect?.addEventListener("change", () => {
    try {
      localStorage.setItem(
        POPULAR_SETS_FORMAT_KEY,
        popularSetsFormatSelect.value,
      );
    } catch {
      // Not remembered; nothing else depends on it.
    }

    renderBuilderPopularSets();
  });

  popularSetsContainer?.addEventListener("click", (event) => {
    const chip = event.target.closest(".popular-set-chip");
    const pokemon = getSelectedPokemon();

    if (!chip || chip.disabled || !pokemon) {
      return;
    }

    const { kind, value } = chip.dataset;

    if (kind === "move") {
      applyPopularMove(pokemon, value);
    } else if (kind === "item") {
      pokemon.item = value;
      itemCombobox?.setValue(value);
    } else if (kind === "ability") {
      pokemon.ability = value;
      abilitySelect.value = value;
      renderBuilderDefensiveChart();
    } else if (kind === "spread") {
      applyPopularSpread(pokemon, value, JSON.parse(chip.dataset.evs));
    }

    renderBuilderPopularSets();
  });

  /*
   * The save button starts disabled in the markup and is only enabled once
   * the builder is ready. When editing, saving before the saved Pokémon
   * finish loading would submit an empty team.
   */
  renderBuilderDefensiveChart();
  renderBuilderPopularSets();

  initializePokemonBrowser()
    .then(() => {
      if (window.BRYMON_IS_EDITING && window.BRYMON_INITIAL_TEAM) {
        return hydrateInitialTeam(window.BRYMON_INITIAL_TEAM);
      }
    })
    .finally(() => {
      if (saveTeamButton) {
        saveTeamButton.disabled = false;
      }
    });

  searchInput.addEventListener("input", () => {
    clearTimeout(state.searchTimeout);

    state.searchTimeout = setTimeout(() => {
      applyFilters();
    }, 250);
  });

  generationSelect.addEventListener("change", applyFilters);
  typeSelect.addEventListener("change", applyFilters);
  sortSelect.addEventListener("change", applyFilters);

  resultsContainer.addEventListener("click", async (event) => {
    const addButton = event.target.closest(".pokemon-result-add-button");

    if (!addButton) {
      return;
    }

    const pokemonName = addButton.dataset.pokemonName;

    if (!pokemonName) {
      return;
    }

    addButton.disabled = true;

    try {
      const pokemon = await getPokemonDetails(pokemonName);

      addPokemonToTeam(pokemon);
    } catch (error) {
      console.error(error);

      showToast("Couldn't load that Pokémon. Please try again.", {
        type: "error",
      });
    } finally {
      addButton.disabled = false;
    }
  });

  async function initializePokemonBrowser() {
    const NATIONAL_POKEDEX_TOTAL = 1025;

    // Upper bound covering every Pokémon resource (default forms plus
    // alternate forms), so SELECTABLE_POKEMON_FORMS can be picked out of it.
    const ALL_POKEMON_RESOURCES_LIMIT = 3000;

    setPokemonBrowserDisabled(true);
    renderStatus("Loading Pokémon data...");

    try {
      const [
        pokemonResponse,
        generationResponse,
        typeResponse,
        itemResponse,
        natureResponse,
      ] = await Promise.all([
        fetch(
          `https://pokeapi.co/api/v2/pokemon?limit=${ALL_POKEMON_RESOURCES_LIMIT}`,
        ),
        fetch("https://pokeapi.co/api/v2/generation?limit=20"),
        fetch("https://pokeapi.co/api/v2/type?limit=50"),
        fetch("https://pokeapi.co/api/v2/item?limit=3000"),
        fetch("https://pokeapi.co/api/v2/nature?limit=50"),
      ]);

      if (
        !pokemonResponse.ok ||
        !generationResponse.ok ||
        !typeResponse.ok ||
        !itemResponse.ok ||
        !natureResponse.ok
      ) {
        throw new Error("Unable to load Pokémon browser data.");
      }

      const pokemonData = await pokemonResponse.json();
      const generationData = await generationResponse.json();
      const typeData = await typeResponse.json();
      const itemData = await itemResponse.json();
      const natureData = await natureResponse.json();

      state.pokemonList = pokemonData.results
        .map((pokemon) => ({
          name: pokemon.name,
          url: pokemon.url,
          id: getPokemonIdFromUrl(pokemon.url),
          // Lets "hisuian" find "samurott-hisui".
          searchName: normalizePokemonName(
            formatPokemonDisplayName(pokemon.name),
          ),
        }))
        .filter((pokemon) => {
          return (
            pokemon.id <= NATIONAL_POKEDEX_TOTAL ||
            SELECTABLE_POKEMON_FORMS.has(pokemon.name)
          );
        });

      state.itemList = itemData.results.map((item) => item.name);

      state.natureList = natureData.results.map((nature) => nature.name);

      itemCombobox?.setOptions(state.itemList);

      populateNatureSelect(state.natureList);
      populateGenerationFilter(generationData.results);
      populateTypeFilter(typeData.results);

      renderEmptyState(
        "Find a Pokémon",
        "Start typing a Pokémon name or choose a filter.",
      );

      updateResultCount(0);
    } catch (error) {
      console.error(error);

      renderEmptyState(
        "Unable to load Pokémon",
        "Please refresh the page and try again.",
      );
    } finally {
      setPokemonBrowserDisabled(false);
    }
  }

  function populateGenerationFilter(generations) {
    const fragment = document.createDocumentFragment();

    generations.forEach((generation) => {
      const option = document.createElement("option");

      option.value = generation.name;
      option.textContent = formatGenerationName(generation.name);

      fragment.appendChild(option);
    });

    generationSelect.appendChild(fragment);
  }

  function formatGenerationName(name) {
    const romanNumeral = name.replace("generation-", "");

    return `Generation ${romanNumeral.toUpperCase()}`;
  }

  function populateTypeFilter(types) {
    const excludedTypes = new Set(["unknown", "shadow", "stellar"]);

    const validTypes = types
      .filter((type) => !excludedTypes.has(type.name))
      .sort((firstType, secondType) =>
        firstType.name.localeCompare(secondType.name),
      );

    const fragment = document.createDocumentFragment();

    validTypes.forEach((type) => {
      const option = document.createElement("option");

      option.value = type.name;
      option.textContent = formatPokemonName(type.name);

      fragment.appendChild(option);
    });

    typeSelect.appendChild(fragment);
  }

  function populateNatureSelect(natures) {
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select nature";

    const fragment = document.createDocumentFragment();
    fragment.appendChild(placeholder);

    [...natures]
      .sort((first, second) => first.localeCompare(second))
      .forEach((nature) => {
        const option = document.createElement("option");
        option.value = nature;

        const effect = NATURE_STAT_EFFECTS[nature];

        option.textContent = effect
          ? `${formatPokemonName(nature)} ` +
            `(+${STAT_ABBREVIATIONS[effect[0]]} / ` +
            `−${STAT_ABBREVIATIONS[effect[1]]})`
          : formatPokemonName(nature);

        fragment.appendChild(option);
      });

    natureSelect.replaceChildren(fragment);
  }

  async function applyFilters() {
    const query = normalizeSearchQuery(searchInput.value);
    const selectedGeneration = generationSelect.value;
    const selectedType = typeSelect.value;
    const selectedSort = sortSelect.value;

    state.filterVersion += 1;

    const currentFilterVersion = state.filterVersion;

    const hasSearch = query.length >= 2;
    const hasGeneration = selectedGeneration !== "";
    const hasType = selectedType !== "";

    if (!hasSearch && !hasGeneration && !hasType) {
      renderEmptyState(
        "Find a Pokémon",
        "Start typing a Pokémon name or choose a filter.",
      );

      updateResultCount(0);
      return;
    }

    let matches = [...state.pokemonList];

    if (hasSearch) {
      matches = matches.filter((pokemon) => {
        return (
          normalizePokemonName(pokemon.name).includes(query) ||
          pokemon.searchName.includes(query)
        );
      });
    }

    renderStatus("Filtering Pokémon...");

    try {
      let generationSpecies = null;

      if (hasGeneration) {
        generationSpecies = await getGenerationSpecies(selectedGeneration);
      }

      /*
       * Pokémon details contain both the Pokémon's type and its base
       * species. We cache every response, so repeated filtering gets
       * much faster.
       */
      const detailedMatches = await Promise.all(
        matches.map((pokemon) => getPokemonDetails(pokemon.name)),
      );

      if (currentFilterVersion !== state.filterVersion) {
        return;
      }

      let filteredPokemon = detailedMatches;

      if (hasGeneration && generationSpecies) {
        filteredPokemon = filteredPokemon.filter((pokemon) => {
          return generationSpecies.has(pokemon.species.name);
        });
      }

      if (hasType) {
        filteredPokemon = filteredPokemon.filter((pokemon) => {
          return pokemon.types.some((typeEntry) => {
            return typeEntry.type.name === selectedType;
          });
        });
      }

      sortPokemon(filteredPokemon, selectedSort);

      function sortPokemon(pokemon, sortValue) {
        pokemon.sort((firstPokemon, secondPokemon) => {
          switch (sortValue) {
            case "name-desc":
              return secondPokemon.name.localeCompare(firstPokemon.name);

            // Forms sort next to their species (Samurott, then Hisuian
            // Samurott) instead of after #1025 by their PokéAPI id.
            case "id-asc":
              return (
                getNationalDexNumber(firstPokemon) -
                  getNationalDexNumber(secondPokemon) ||
                firstPokemon.id - secondPokemon.id
              );

            case "id-desc":
              return (
                getNationalDexNumber(secondPokemon) -
                  getNationalDexNumber(firstPokemon) ||
                firstPokemon.id - secondPokemon.id
              );

            case "name-asc":
            default:
              return firstPokemon.name.localeCompare(secondPokemon.name);
          }
        });
      }

      updateResultCount(filteredPokemon.length);

      if (filteredPokemon.length === 0) {
        renderEmptyState(
          "No Pokémon found",
          "Try changing your search or filters.",
        );

        return;
      }

      renderPokemonResults(filteredPokemon.slice(0, 30));
    } catch (error) {
      console.error(error);

      if (currentFilterVersion !== state.filterVersion) {
        return;
      }

      renderEmptyState("Unable to filter Pokémon", "Please try again.");
    }
  }

  clearFiltersButton?.addEventListener("click", () => {
    clearTimeout(state.searchTimeout);

    // Invalidate any filter request that is still running.
    state.filterVersion += 1;

    searchInput.value = "";
    generationSelect.value = "";
    typeSelect.value = "";
    sortSelect.value = "name-asc";

    updateResultCount(0);

    renderEmptyState(
      "Find a Pokémon",
      "Start typing a Pokémon name or choose a filter.",
    );

    searchInput.focus();
  });

  async function getGenerationSpecies(generationName) {
    if (state.generationCache.has(generationName)) {
      return state.generationCache.get(generationName);
    }

    const response = await fetch(
      `https://pokeapi.co/api/v2/generation/${encodeURIComponent(
        generationName,
      )}`,
    );

    if (!response.ok) {
      throw new Error(`Generation request failed: ${response.status}`);
    }

    const generation = await response.json();

    const speciesNames = new Set(
      generation.pokemon_species.map((species) => species.name),
    );

    state.generationCache.set(generationName, speciesNames);

    return speciesNames;
  }

  async function getPokemonDetails(name) {
    if (state.detailCache.has(name)) {
      return state.detailCache.get(name);
    }

    let response = await fetchPokemonResource(name);

    /*
     * Showdown names some default forms by species ("Shaymin",
     * "Landorus", "Urshifu"), but PokéAPI names them by form
     * ("shaymin-land"). The species resource says which form is default.
     */
    if (response.status === 404) {
      const defaultFormName = await getDefaultFormName(name);

      if (defaultFormName) {
        response = await fetchPokemonResource(defaultFormName);
      }
    }

    if (!response.ok) {
      const error = new Error(
        `Pokémon request failed for ${name}: ${response.status}`,
      );
      error.status = response.status;
      throw error;
    }

    const pokemon = await response.json();

    state.detailCache.set(name, pokemon);
    state.detailCache.set(pokemon.name, pokemon);

    return pokemon;
  }

  function fetchPokemonResource(name) {
    return fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(name)}`);
  }

  // "shaymin" -> "shaymin-land"; null if there's no such species.
  async function getDefaultFormName(speciesName) {
    const response = await fetch(
      `https://pokeapi.co/api/v2/pokemon-species/${encodeURIComponent(
        speciesName,
      )}`,
    );

    if (!response.ok) {
      return null;
    }

    const species = await response.json();

    return (
      species.varieties.find((variety) => variety.is_default)?.pokemon.name ??
      null
    );
  }

  async function hydrateInitialTeam(initialTeam) {
    teamNameInput.value = initialTeam.name ?? "";
    teamNotesInput.value = initialTeam.notes ?? "";

    const savedPokemon = Array.isArray(initialTeam.pokemon)
      ? initialTeam.pokemon
      : [];

    for (const savedEntry of savedPokemon) {
      const slotIndex = Number(savedEntry.slot_number) - 1;

      if (slotIndex < 0 || slotIndex >= teamState.slots.length) {
        continue;
      }

      const pokemonIdentifier =
        savedEntry.pokemon_name || savedEntry.pokemon_api_id;

      try {
        const pokemonDetails = await getPokemonDetails(
          String(pokemonIdentifier),
        );

        const hydratedPokemon = createTeamPokemon(pokemonDetails);

        hydratedPokemon.nickname = savedEntry.nickname ?? "";

        hydratedPokemon.ability = savedEntry.ability ?? "";

        hydratedPokemon.item =
          getRequiredItem(hydratedPokemon.name) ?? savedEntry.item ?? "";

        hydratedPokemon.nature = savedEntry.nature ?? "";

        hydratedPokemon.moves = [
          savedEntry.move_1 ?? "",
          savedEntry.move_2 ?? "",
          savedEntry.move_3 ?? "",
          savedEntry.move_4 ?? "",
        ];

        hydratedPokemon.evs = {
          hp: Number(savedEntry.hp_ev ?? 0),
          attack: Number(savedEntry.attack_ev ?? 0),
          defense: Number(savedEntry.defense_ev ?? 0),
          specialAttack: Number(savedEntry.special_attack_ev ?? 0),
          specialDefense: Number(savedEntry.special_defense_ev ?? 0),
          speed: Number(savedEntry.speed_ev ?? 0),
        };

        hydratedPokemon.ivs = {
          hp: Number(savedEntry.hp_iv ?? 31),
          attack: Number(savedEntry.attack_iv ?? 31),
          defense: Number(savedEntry.defense_iv ?? 31),
          specialAttack: Number(savedEntry.special_attack_iv ?? 31),
          specialDefense: Number(savedEntry.special_defense_iv ?? 31),
          speed: Number(savedEntry.speed_iv ?? 31),
        };

        teamState.slots[slotIndex] = hydratedPokemon;

        renderTeamSlot(slotIndex);
      } catch (error) {
        console.error(
          `Unable to hydrate Pokémon in slot ${slotIndex + 1}.`,
          error,
        );
      }
    }

    updateTeamSummary();

    const firstPopulatedSlot = teamState.slots.findIndex(Boolean);

    if (firstPopulatedSlot !== -1) {
      selectTeamSlot(firstPopulatedSlot);
    }
  }

  function renderPokemonResults(pokemonResults) {
    const fragment = document.createDocumentFragment();

    pokemonResults.forEach((pokemon) => {
      fragment.appendChild(createPokemonResultCard(pokemon));
    });

    resultsContainer.replaceChildren(fragment);
  }

  function createPokemonResultCard(pokemon) {
    const result = document.createElement("article");
    result.className = "pokemon-search-result";

    const image = document.createElement("img");
    image.className = "pokemon-search-result-image";
    image.src =
      pokemon.sprites.front_default ??
      pokemon.sprites.other["official-artwork"].front_default ??
      "";
    image.alt = formatPokemonDisplayName(pokemon.name);
    image.loading = "lazy";
    image.width = 56;
    image.height = 56;

    const content = document.createElement("div");
    content.className = "pokemon-search-result-content";

    const headingRow = document.createElement("div");
    headingRow.className = "pokemon-search-result-heading";

    const name = document.createElement("strong");
    name.className = "pokemon-search-result-name";
    name.textContent = formatPokemonDisplayName(pokemon.name);

    const number = document.createElement("span");
    number.className = "pokemon-search-result-number";
    number.textContent = formatDexNumber(getNationalDexNumber(pokemon));

    headingRow.append(name, number);

    const typeList = document.createElement("div");
    typeList.className = "pokemon-search-result-types";

    pokemon.types.forEach((typeEntry) => {
      const type = document.createElement("span");

      type.className = `pokemon-type-badge pokemon-type-${typeEntry.type.name}`;

      type.textContent = formatPokemonName(typeEntry.type.name);

      typeList.appendChild(type);
    });

    content.append(headingRow, typeList);

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "pokemon-result-add-button";
    addButton.dataset.pokemonName = pokemon.name;
    addButton.setAttribute(
      "aria-label",
      `Add ${formatPokemonDisplayName(pokemon.name)} to team`,
    );
    addButton.textContent = "+";

    result.append(image, content, addButton);

    return result;
  }

  function renderStatus(message) {
    const status = document.createElement("div");
    status.className = "pokemon-search-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    const spinner = document.createElement("span");
    spinner.className = "pokemon-search-spinner";
    spinner.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = message;

    status.append(spinner, text);

    resultsContainer.replaceChildren(status);
  }

  function setPokemonBrowserDisabled(disabled) {
    searchInput.disabled = disabled;
    generationSelect.disabled = disabled;
    typeSelect.disabled = disabled;
    sortSelect.disabled = disabled;

    if (clearFiltersButton) {
      clearFiltersButton.disabled = disabled;
    }
  }

  function renderEmptyState(title, message) {
    const wrapper = document.createElement("div");
    wrapper.className = "pokemon-search-empty";

    const icon = document.createElement("span");
    icon.className = "search-empty-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "?";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = message;

    wrapper.append(icon, heading, paragraph);

    resultsContainer.replaceChildren(wrapper);
  }

  function updateResultCount(count) {
    resultCount.textContent = `${count} ${count === 1 ? "result" : "results"}`;
  }

  function addPokemonToTeam(pokemon) {
    const emptySlotIndex = teamState.slots.findIndex((slot) => slot === null);

    if (emptySlotIndex === -1) {
      showToast("Your team already has six Pokémon.", {
        type: "info",
        title: "Team is full",
      });
      return;
    }

    teamState.slots[emptySlotIndex] = createTeamPokemon(pokemon);

    renderTeamSlot(emptySlotIndex);
    updateTeamSummary();
    selectTeamSlot(emptySlotIndex);
  }

  function createTeamPokemon(pokemon) {
    const abilities = pokemon.abilities.map((entry) => entry.ability.name);

    // A Mega has exactly one ability, so it is filled in up front.
    const isMega = pokemon.name in MEGA_STONES;

    return {
      // PokéAPI resource id: what gets saved and looked up later. For forms
      // this differs from the dex number (Hisuian Samurott is 10236, #0503).
      id: pokemon.id,
      dexNumber: getNationalDexNumber(pokemon),
      name: pokemon.name,
      // Used to match usage stats, which name default forms by species.
      speciesName: pokemon.species.name,
      isDefaultForm: pokemon.is_default,

      image:
        pokemon.sprites.other["official-artwork"].front_default ??
        pokemon.sprites.front_default ??
        "",

      types: pokemon.types.map((entry) => entry.type.name),

      abilities,

      availableMoves: pokemon.moves.map((entry) => entry.move.name),

      stats: Object.fromEntries(
        pokemon.stats.map((entry) => [entry.stat.name, entry.base_stat]),
      ),

      nickname: "",
      ability: isMega && abilities.length === 1 ? abilities[0] : "",
      item: getRequiredItem(pokemon.name) ?? "",
      nature: "",

      moves: ["", "", "", ""],

      ivs: {
        hp: 31,
        attack: 31,
        defense: 31,
        specialAttack: 31,
        specialDefense: 31,
        speed: 31,
      },

      evs: {
        hp: 0,
        attack: 0,
        defense: 0,
        specialAttack: 0,
        specialDefense: 0,
        speed: 0,
      },
    };
  }

  function renderTeamSlot(slotIndex) {
    const slotButton = teamSlots[slotIndex];
    const pokemon = teamState.slots[slotIndex];

    if (!slotButton) {
      return;
    }

    if (!pokemon) {
      renderEmptyTeamSlot(slotIndex);
      return;
    }

    slotButton.dataset.populated = "true";

    slotButton.setAttribute(
      "aria-label",
      `Configure ${formatPokemonDisplayName(pokemon.name)} in slot ${slotIndex + 1}`,
    );

    slotButton.innerHTML = `
    <img
      class="team-slot-pokemon-image"
      src="${pokemon.image}"
      alt=""
    >

    <span class="team-slot-pokemon-name">
      ${formatPokemonDisplayName(pokemon.name)}
    </span>

    <span class="team-slot-pokemon-number">
      ${formatDexNumber(pokemon.dexNumber)}
    </span>
  `;
  }

  function renderEmptyTeamSlot(slotIndex) {
    const slotButton = teamSlots[slotIndex];

    slotButton.dataset.populated = "false";

    slotButton.setAttribute(
      "aria-label",
      `Add Pokémon to slot ${slotIndex + 1}`,
    );

    slotButton.innerHTML = `
    <span class="slot-index">
      ${slotIndex + 1}
    </span>

    <span class="slot-plus" aria-hidden="true">
      +
    </span>

    <span class="slot-number">
      Add Pokémon
    </span>
  `;
  }

  teamSlots.forEach((slotButton, slotIndex) => {
    slotButton.addEventListener("click", () => {
      if (!teamState.slots[slotIndex]) {
        return;
      }

      selectTeamSlot(slotIndex);
    });
  });

  function selectTeamSlot(slotIndex) {
    const pokemon = teamState.slots[slotIndex];

    if (!pokemon) {
      return;
    }

    teamState.selectedSlot = slotIndex;

    teamSlots.forEach((slotButton, index) => {
      slotButton.classList.toggle("is-selected", index === slotIndex);
    });

    renderSelectedPokemon(pokemon, slotIndex);
  }

  function renderSelectedPokemon(pokemon, slotIndex) {
    selectedPokemonEmpty.hidden = true;
    selectedPokemonEditor.hidden = false;

    selectedSlotInput.value = String(slotIndex + 1);
    selectedPokemonIdInput.value = String(pokemon.id);

    selectedPokemonImage.src = pokemon.image;
    selectedPokemonImage.alt = formatPokemonDisplayName(pokemon.name);

    selectedPokemonName.textContent = formatPokemonDisplayName(pokemon.name);

    selectedPokemonNumber.textContent = formatDexNumber(pokemon.dexNumber);

    renderSelectedPokemonTypes(pokemon.types);

    nicknameInput.value = pokemon.nickname;

    populateSelect(
      abilitySelect,
      pokemon.abilities,
      "Select ability",
      pokemon.ability,
    );

    itemCombobox?.setValue(pokemon.item);

    const itemIsLocked = getRequiredItem(pokemon.name) !== null;

    itemCombobox?.setDisabled(itemIsLocked);

    if (itemHint) {
      itemHint.hidden = !itemIsLocked;
    }

    natureSelect.value = pokemon.nature;

    moveComboboxes.forEach((combobox, moveIndex) => {
      combobox?.setOptions(pokemon.availableMoves);
      combobox?.setValue(pokemon.moves[moveIndex]);
    });

    Object.entries(ivInputs).forEach(([statName, input]) => {
      if (input) {
        input.value = String(pokemon.ivs[statName]);
      }
    });

    Object.entries(evInputs).forEach(([statName, input]) => {
      if (input) {
        input.value = String(pokemon.evs[statName]);
      }
    });

    updateEvTotal();
    renderPokemonStats(pokemon.stats);
    renderBuilderPopularSets();
  }

  function renderSelectedPokemonTypes(types) {
    selectedPokemonTypes.replaceChildren();

    types.forEach((typeName) => {
      const badge = document.createElement("span");

      badge.className = `pokemon-type-badge pokemon-type-${typeName}`;

      badge.textContent = formatPokemonName(typeName);

      selectedPokemonTypes.appendChild(badge);
    });
  }

  function renderPokemonStats(stats) {
    document.querySelector("#stat-hp").textContent = stats.hp ?? "—";

    document.querySelector("#stat-attack").textContent = stats.attack ?? "—";

    document.querySelector("#stat-defense").textContent = stats.defense ?? "—";

    document.querySelector("#stat-special-attack").textContent =
      stats["special-attack"] ?? "—";

    document.querySelector("#stat-special-defense").textContent =
      stats["special-defense"] ?? "—";

    document.querySelector("#stat-speed").textContent = stats.speed ?? "—";
  }

  natureSelect.addEventListener("change", () => {
    const pokemon = getSelectedPokemon();

    if (!pokemon) {
      return;
    }

    pokemon.nature = natureSelect.value;
    renderBuilderPopularSets();
  });

  nicknameInput.addEventListener("input", () => {
    const pokemon = getSelectedPokemon();

    if (!pokemon) {
      return;
    }

    pokemon.nickname = nicknameInput.value;
  });

  abilitySelect.addEventListener("change", () => {
    const pokemon = getSelectedPokemon();

    if (!pokemon) {
      return;
    }

    pokemon.ability = abilitySelect.value;

    // Abilities like Levitate change the defensive chart.
    renderBuilderDefensiveChart();
    renderBuilderPopularSets();
  });

  deletePokemonButton.addEventListener("click", () => {
    const slotIndex = teamState.selectedSlot;

    if (slotIndex === null) {
      return;
    }

    teamState.slots[slotIndex] = null;
    teamState.selectedSlot = null;

    renderEmptyTeamSlot(slotIndex);
    updateTeamSummary();
    clearSelectedPokemonEditor();
  });

  function clearSelectedPokemonEditor() {
    teamSlots.forEach((slotButton) => {
      slotButton.classList.remove("is-selected");
    });

    selectedPokemonEditor.hidden = true;
    selectedPokemonEmpty.hidden = false;

    selectedSlotInput.value = "";
    selectedPokemonIdInput.value = "";

    selectedPokemonImage.src = "";
    selectedPokemonImage.alt = "";
    selectedPokemonName.textContent = "";
    selectedPokemonNumber.textContent = "";
    selectedPokemonTypes.replaceChildren();

    nicknameInput.value = "";

    populateSelect(abilitySelect, [], "Select ability", "");
    natureSelect.value = "";

    itemCombobox?.setValue("");
    itemCombobox?.setDisabled(false);

    if (itemHint) {
      itemHint.hidden = true;
    }

    moveComboboxes.forEach((combobox) => {
      combobox?.setOptions([]);
      combobox?.setValue("");
    });

    Object.values(evInputs).forEach((input) => {
      if (input) {
        input.value = "0";
      }
    });

    Object.values(ivInputs).forEach((input) => {
      if (input) {
        input.value = "31";
      }
    });

    evTotal.textContent = "0 / 510 EVs";
    evTotalError.hidden = true;

    renderPokemonStats({});
    renderBuilderPopularSets();
  }

  resetIvsButton?.addEventListener("click", () => {
    const pokemon = getSelectedPokemon();

    if (!pokemon) {
      return;
    }

    const value = clampNumber(31, 0, 31);

    Object.keys(pokemon.ivs).forEach((statName) => {
      pokemon.ivs[statName] = value;

      if (ivInputs[statName]) {
        ivInputs[statName].value = value;
      }
    });
  });

  Object.entries(evInputs).forEach(([statName, input]) => {
    input?.addEventListener("input", () => {
      const pokemon = getSelectedPokemon();

      if (!pokemon) {
        return;
      }

      pokemon.evs[statName] = clampNumber(input.value, 0, 252);

      input.value = pokemon.evs[statName];

      updateEvTotal();
      renderBuilderPopularSets();
    });
  });

  Object.entries(ivInputs).forEach(([statName, input]) => {
    input?.addEventListener("input", () => {
      const pokemon = getSelectedPokemon();

      if (!pokemon) {
        return;
      }

      pokemon.ivs[statName] = clampNumber(input.value, 0, 31);

      input.value = pokemon.ivs[statName];
    });
  });

  function updateEvTotal() {
    const pokemon = getSelectedPokemon();

    if (!pokemon || !evTotal || !evTotalError) {
      return;
    }

    const total = calculateTotalEvs(pokemon.evs);

    evTotal.textContent = `${total} / 510 EVs`;

    const exceedsLimit = total > 510;

    evTotal.classList.toggle("error", exceedsLimit);
    evTotalError.hidden = !exceedsLimit;
    evTotalError.textContent = exceedsLimit
      ? "Total EVs cannot exceed 510."
      : "";
  }

  function renderBuilderDefensiveChart() {
    renderDefensiveChart(
      defensiveChartContainer,
      teamState.slots.filter(Boolean).map((pokemon) => ({
        name: formatPokemonDisplayName(pokemon.name),
        image: pokemon.image,
        types: pokemon.types,
        ability: pokemon.ability,
      })),
    );
  }

  async function renderBuilderPopularSets() {
    if (!popularSetsContainer || !popularSetsFormatSelect) {
      return;
    }

    const pokemon = getSelectedPokemon();

    if (!pokemon) {
      renderPopularSetsMessage(
        popularSetsContainer,
        "Select a Pokémon to see what players run on it.",
      );
      return;
    }

    const format = popularSetsFormatSelect.value;

    // Ignore a response if the selection or format changed while it loaded.
    state.usageRequestVersion += 1;
    const requestVersion = state.usageRequestVersion;

    let stats = state.usageStatsCache.get(format);

    if (!stats) {
      renderPopularSetsMessage(popularSetsContainer, "Loading popular sets...");

      try {
        stats = await fetchUsageStats(format);
      } catch (error) {
        console.error("Popular sets error:", error);

        if (requestVersion === state.usageRequestVersion) {
          renderPopularSetsMessage(
            popularSetsContainer,
            "Popular sets are unavailable right now.",
          );
        }

        return;
      }

      if (requestVersion !== state.usageRequestVersion) {
        return;
      }
    }

    renderPopularSets(popularSetsContainer, {
      entry: findUsageEntry(stats, pokemon),
      pokemon,
      formatName: stats.formatName,
      itemIsLocked: getRequiredItem(pokemon.name) !== null,
    });
  }

  async function fetchUsageStats(format) {
    const response = await fetch(`/api/usage/${encodeURIComponent(format)}`, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(`Usage stats request failed: ${response.status}`);
    }

    const stats = await response.json();

    state.usageStatsCache.set(format, stats);

    return stats;
  }

  // Fills the first empty move slot.
  function applyPopularMove(pokemon, move) {
    if (pokemon.moves.includes(move)) {
      return;
    }

    const emptyIndex = pokemon.moves.findIndex((slot) => !slot);

    if (emptyIndex === -1) {
      showToast(
        `All four move slots are full. Clear one to add ${formatPokemonName(move)}.`,
        { type: "info", title: "Moves are full" },
      );
      return;
    }

    pokemon.moves[emptyIndex] = move;
    moveComboboxes[emptyIndex]?.setValue(move);
  }

  // Sets the nature and EVs; IVs are left as they are.
  function applyPopularSpread(pokemon, nature, evs) {
    pokemon.nature = nature;
    natureSelect.value = nature;

    Object.entries(evs).forEach(([stat, value]) => {
      pokemon.evs[USAGE_STAT_TO_BUILDER_STAT[stat]] = value;
    });

    Object.entries(evInputs).forEach(([statName, input]) => {
      if (input) {
        input.value = String(pokemon.evs[statName]);
      }
    });

    updateEvTotal();
  }

  function updateTeamSummary() {
    const populatedSlots = teamState.slots.filter(Boolean);

    summaryPokemonCount.textContent = `${populatedSlots.length}/6`;

    renderBuilderDefensiveChart();

    const teamTypes = [
      ...new Set(populatedSlots.flatMap((pokemon) => pokemon.types)),
    ];

    summaryTeamTypes.replaceChildren();

    if (teamTypes.length === 0) {
      summaryTeamTypes.textContent = "—";
      return;
    }

    teamTypes.forEach((typeName) => {
      const badge = document.createElement("span");

      badge.className = `pokemon-type-badge pokemon-type-${typeName}`;

      badge.textContent = formatPokemonName(typeName);

      summaryTeamTypes.appendChild(badge);
    });
  }

  function getSelectedPokemon() {
    if (teamState.selectedSlot === null) {
      return null;
    }

    return teamState.slots[teamState.selectedSlot];
  }

  function buildTeamPayload() {
    return {
      name: teamNameInput.value.trim(),
      notes: teamNotesInput.value.trim(),

      pokemon: teamState.slots
        .map((pokemon, index) => {
          if (!pokemon) {
            return null;
          }

          return {
            slot_number: index + 1,
            pokemon_api_id: pokemon.id,
            pokemon_name: pokemon.name,
            nickname: pokemon.nickname || null,
            ability: pokemon.ability || null,
            item: pokemon.item || null,
            nature: pokemon.nature || null,
            move_1: pokemon.moves[0] || null,
            move_2: pokemon.moves[1] || null,
            move_3: pokemon.moves[2] || null,
            move_4: pokemon.moves[3] || null,

            hp_ev: pokemon.evs.hp,
            attack_ev: pokemon.evs.attack,
            defense_ev: pokemon.evs.defense,
            special_attack_ev: pokemon.evs.specialAttack,
            special_defense_ev: pokemon.evs.specialDefense,
            speed_ev: pokemon.evs.speed,

            hp_iv: pokemon.ivs.hp,
            attack_iv: pokemon.ivs.attack,
            defense_iv: pokemon.ivs.defense,
            special_attack_iv: pokemon.ivs.specialAttack,
            special_defense_iv: pokemon.ivs.specialDefense,
            speed_iv: pokemon.ivs.speed,
          };
        })
        .filter(Boolean),
    };
  }

  function validateTeamPayload(payload) {
    const errors = [];

    if (!payload.name) {
      errors.push("Team name is required.");
    }

    if (payload.name.length > 100) {
      errors.push("Team name must be 100 characters or less.");
    }

    if (payload.pokemon.length === 0) {
      errors.push("Add at least one Pokémon to your team.");
    }

    payload.pokemon.forEach((pokemon, index) => {
      const totalEvs =
        pokemon.hp_ev +
        pokemon.attack_ev +
        pokemon.defense_ev +
        pokemon.special_attack_ev +
        pokemon.special_defense_ev +
        pokemon.speed_ev;

      if (totalEvs > 510) {
        errors.push(`Pokémon in slot ${index + 1} exceeds the 510 EV limit.`);
      }
    });

    return errors;
  }

  teamBuilderForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const isEditing = Boolean(window.BRYMON_IS_EDITING);
    const initialTeam = window.BRYMON_INITIAL_TEAM;
    const payload = buildTeamPayload();
    const errors = validateTeamPayload(payload);

    if (errors.length > 0) {
      showToast(errors.join(" "), {
        type: "error",
        title: "Check your team",
        duration: 6000,
      });

      return;
    }

    if (!saveTeamButton) {
      console.error("Save Team button was not found.");
      return;
    }

    if (saveTeamButton.disabled) {
      return;
    }

    saveTeamButton.disabled = true;
    saveTeamButton.textContent = isEditing ? "Updating..." : "Saving...";

    teamBuilderForm.setAttribute("aria-busy", "true");

    // Declared outside the try so the finally block can read it. Only a
    // successful save leaves the button disabled, while the page redirects.
    let requestSucceeded = false;

    try {
      // console.log("Submitting payload:", payload);
      const requestUrl =
        isEditing && initialTeam?.id ? `/teams/${initialTeam.id}` : "/teams";
      const response = await fetch(requestUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-Token": window.BRYMON_CSRF_TOKEN,
        },
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();

      // console.log("Status:", response.status);
      // console.log("Raw response:", responseText);

      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          "The server did not return valid JSON. Check the console response.",
        );
      }

      if (!response.ok) {
        console.error("Server validation errors:", result.errors);

        throw new Error(result.message ?? "Unable to save the team.");
      }

      // console.log("Saved team:", result);

      const successMessage = isEditing
        ? "Team updated successfully."
        : "Team saved successfully.";

      requestSucceeded = true;

      window.location.href = `/teams?success=${encodeURIComponent(successMessage)}`;
    } catch (error) {
      console.error("Save error:", error);

      showToast(
        error instanceof Error ? error.message : "Unable to save the team.",
        {
          type: "error",
          title: isEditing ? "Unable to update team" : "Unable to save team",
          duration: 6000,
        },
      );
    } finally {
      if (!requestSucceeded) {
        saveTeamButton.disabled = false;
        saveTeamButton.textContent = isEditing ? "Update Team" : "Save Team";
        teamBuilderForm.removeAttribute("aria-busy");
      }
    }
  });

  exportShowdownButton?.addEventListener("click", async () => {
    const showdownText = exportTeamToShowdown(teamState.slots);

    if (!showdownText) {
      showToast("Add at least one Pokémon before exporting.", {
        type: "error",
        title: "Nothing to export",
      });

      return;
    }

    try {
      await navigator.clipboard.writeText(showdownText);

      showToast("Showdown team copied to your clipboard.", {
        type: "success",
        title: "Export complete",
      });
    } catch (error) {
      console.error("Clipboard export failed:", error);

      showToast("Unable to copy the Showdown team.", {
        type: "error",
        title: "Export failed",
      });
    }
  });

  importShowdownButton?.addEventListener("click", () => {
    hideShowdownImportError();
    importShowdownDialog?.showModal();
    showdownImportText?.focus();
  });

  // The error is about the old paste; editing it clears the error.
  showdownImportText?.addEventListener("input", hideShowdownImportError);

  function showShowdownImportError(message) {
    if (!showdownImportError || !showdownImportErrorMessage) {
      showToast(message, { type: "error", title: "Import failed" });
      return;
    }

    showdownImportErrorMessage.textContent = message;

    // Nothing to report about an empty paste.
    if (reportShowdownImport) {
      reportShowdownImport.hidden = showdownImportText.value.trim() === "";
      reportShowdownImport.href = `/feedback?${new URLSearchParams({
        type: "bug",
        from: window.location.pathname,
        draft: "1",
      })}`;
    }

    showdownImportError.hidden = false;
  }

  function hideShowdownImportError() {
    if (showdownImportError) {
      showdownImportError.hidden = true;
    }
  }

  // Saved on click, so the report has the paste and error shown right now.
  reportShowdownImport?.addEventListener("click", () => {
    saveFeedbackDraft({
      summary: "Showdown import failed",
      details: `The import said: ${showdownImportErrorMessage.textContent}`,
      attachment: showdownImportText.value,
    });
  });

  /*
   * The import is all or nothing: one unknown Pokémon stops it, so the
   * error says which one instead of PokéAPI's status code.
   */
  async function getImportedPokemonDetails(imported, index) {
    const label = `${imported.speciesText} (Pokémon ${index + 1})`;

    try {
      return await getPokemonDetails(imported.species);
    } catch (error) {
      console.error("Showdown import lookup failed:", error);

      throw new Error(
        error.status === 404
          ? `Couldn't find ${label}. Check the species name.`
          : `Couldn't load ${label} from PokéAPI. Please try again.`,
      );
    }
  }

  confirmShowdownImport?.addEventListener("click", async () => {
    try {
      const parsedTeam = parseShowdownTeam(showdownImportText.value);

      const importedSlots = [null, null, null, null, null, null];
      const droppedMoves = [];

      for (let index = 0; index < parsedTeam.length; index++) {
        const imported = parsedTeam[index];

        const details = await getImportedPokemonDetails(imported, index);

        const pokemon = createTeamPokemon(details);

        pokemon.nickname = imported.nickname;
        pokemon.item = getRequiredItem(pokemon.name) ?? imported.item;
        // Keep a Mega's ability if the pasted set omits it.
        pokemon.ability = imported.ability || pokemon.ability;
        pokemon.nature = imported.nature;

        // Only moves it can learn; the rest are named after the import.
        const moves = splitImportedMoves(
          imported.moves,
          pokemon.availableMoves,
        );

        moves.dropped.forEach((move) => {
          droppedMoves.push(
            `${formatPokemonName(pokemon.name)}: ${formatPokemonName(move)}`,
          );
        });

        pokemon.moves = [
          moves.kept[0] ?? "",
          moves.kept[1] ?? "",
          moves.kept[2] ?? "",
          moves.kept[3] ?? "",
        ];

        pokemon.evs = {
          ...imported.evs,
        };

        pokemon.ivs = {
          ...imported.ivs,
        };

        importedSlots[index] = pokemon;
      }

      teamState.slots = importedSlots;
      teamState.selectedSlot = null;

      teamState.slots.forEach((_, slotIndex) => {
        renderTeamSlot(slotIndex);
      });

      updateTeamSummary();

      if (teamState.slots[0]) {
        selectTeamSlot(0);
      } else {
        clearSelectedPokemonEditor();
      }

      showdownImportText.value = "";
      importShowdownDialog.close();

      if (droppedMoves.length > 0) {
        // Longer than usual: there's a list to read.
        showToast(
          `${parsedTeam.length} Pokémon imported. Left out moves they can't learn in Brymon's move data: ${droppedMoves.join(", ")}.`,
          { type: "info", title: "Team imported, with changes", duration: 10000 },
        );
      } else {
        showToast(`${parsedTeam.length} Pokémon imported successfully.`, {
          type: "success",
          title: "Team imported",
        });
      }
    } catch (error) {
      console.error("Showdown import error:", error);

      showShowdownImportError(
        error instanceof Error ? error.message : "Unable to import the team.",
      );
    }
  });
});

// Showdown names Hidden Power by its type ("Hidden Power [Fire]"), which
// PokéAPI doesn't: it has one hidden-power move, whose type comes from IVs.
const HIDDEN_POWER_WITH_TYPE =
  /^hidden-power-(bug|dark|dragon|electric|fairy|fighting|fire|flying|ghost|grass|ground|ice|normal|poison|psychic|rock|steel|water)$/;

/**
 * An imported set's moves, split into ones the Pokémon can learn in
 * PokéAPI's learnset and ones it can't. Showdown import used to save any
 * move name as written, so a typo or an illegal move went into the team
 * unnoticed.
 */
function splitImportedMoves(moves, availableMoves) {
  const learnable = new Set(availableMoves);
  const kept = [];
  const dropped = [];

  moves.forEach((move) => {
    const isLearnable =
      learnable.has(move) ||
      (HIDDEN_POWER_WITH_TYPE.test(move) && learnable.has("hidden-power"));

    (isLearnable ? kept : dropped).push(move);
  });

  return { kept, dropped };
}

function parseShowdownTeam(text) {
  const normalizedText = String(text).replace(/\r\n/g, "\n").trim();

  if (!normalizedText) {
    throw new Error("Paste at least one Pokémon set.");
  }

  const blocks = normalizedText
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length > 6) {
    throw new Error("A team cannot contain more than six Pokémon.");
  }

  return blocks.map(parseShowdownPokemon);
}

function parseShowdownHeading(line) {
  const [identityWithGender, itemPart = ""] = String(line).split(/\s+@\s+/, 2);

  // "Snowflake (Vulpix-Alola) (F)": drop the gender first, or the match
  // below reads "Vulpix-Alola) (F" as the species.
  const identityPart = identityWithGender.replace(/\s+\([MF]\)$/i, "");

  const nicknameMatch = identityPart.match(/^(.*?)\s+\((.+)\)$/);

  const [nickname, speciesText] = nicknameMatch
    ? [nicknameMatch[1].trim(), nicknameMatch[2].trim()]
    : ["", identityPart.trim()];

  return {
    nickname,

    // As pasted, for error messages ("Ogerpon-Wellspring").
    speciesText,

    species: normalizeShowdownName(speciesText),

    item: normalizeShowdownName(itemPart),
  };
}

function createDefaultShowdownStats(defaultValue) {
  return {
    hp: defaultValue,
    attack: defaultValue,
    defense: defaultValue,
    specialAttack: defaultValue,
    specialDefense: defaultValue,
    speed: defaultValue,
  };
}

const SHOWDOWN_STAT_KEYS = {
  hp: "hp",
  atk: "attack",
  def: "defense",
  spa: "specialAttack",
  spd: "specialDefense",
  spe: "speed",
};

function applyShowdownStats(statObject, valueText) {
  String(valueText)
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      const match = part.match(/^(\d+)\s+(HP|Atk|Def|SpA|SpD|Spe)$/i);

      if (!match) {
        return;
      }

      const value = Number(match[1]);

      const abbreviation = match[2].toLowerCase();

      const property = SHOWDOWN_STAT_KEYS[abbreviation];

      if (!property) {
        return;
      }

      statObject[property] = value;
    });
}

function parseShowdownPokemon(block) {
  const lines = block
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw new Error("An imported Pokémon set is empty.");
  }

  const heading = parseShowdownHeading(lines.shift());

  const parsedPokemon = {
    species: fromShowdownSpecies(heading.species),
    speciesText: heading.speciesText,
    nickname: heading.nickname,
    item: heading.item,
    ability: "",
    nature: "",
    moves: [],
    evs: createDefaultShowdownStats(0),
    ivs: createDefaultShowdownStats(31),
  };

  lines.forEach((line) => {
    if (line.startsWith("Ability:")) {
      parsedPokemon.ability = normalizeShowdownName(
        line.slice("Ability:".length),
      );

      return;
    }

    if (line.startsWith("EVs:")) {
      applyShowdownStats(parsedPokemon.evs, line.slice("EVs:".length));

      return;
    }

    if (line.startsWith("IVs:")) {
      applyShowdownStats(parsedPokemon.ivs, line.slice("IVs:".length));

      return;
    }

    if (line.endsWith(" Nature")) {
      parsedPokemon.nature = normalizeShowdownName(
        line.slice(0, -" Nature".length),
      );

      return;
    }

    if (line.startsWith("- ")) {
      parsedPokemon.moves.push(normalizeShowdownName(line.slice(2)));
    }
  });

  if (parsedPokemon.moves.length > 4) {
    throw new Error(
      `${formatShowdownName(parsedPokemon.species)} has more than four moves.`,
    );
  }

  return parsedPokemon;
}

const SHOWDOWN_STATS = [
  ["hp", "HP"],
  ["attack", "Atk"],
  ["defense", "Def"],
  ["special_attack", "SpA"],
  ["special_defense", "SpD"],
  ["speed", "Spe"],
];

function exportTeamToShowdown(slots) {
  return slots.filter(Boolean).map(formatPokemonForShowdown).join("\n\n");
}

function formatPokemonForShowdown(pokemon) {
  const lines = [];

  // A default form exports as its species ("shaymin-land" -> "Shaymin"):
  // Showdown has no "Shaymin-Land", so the export couldn't be imported.
  const species =
    toShowdownSpecies(pokemon.name) ??
    formatShowdownName(
      pokemon.isDefaultForm && pokemon.speciesName
        ? pokemon.speciesName
        : pokemon.name,
    );

  const nickname = String(pokemon.nickname ?? "").trim();

  let heading = nickname ? `${nickname} (${species})` : species;

  if (pokemon.item) {
    heading += ` @ ${formatShowdownName(pokemon.item)}`;
  }

  lines.push(heading);

  if (pokemon.ability) {
    lines.push(`Ability: ${formatShowdownName(pokemon.ability)}`);
  }

  const evLine = formatShowdownStats("EVs", pokemon.evs, 0);

  if (evLine) {
    lines.push(evLine);
  }

  if (pokemon.nature) {
    lines.push(`${formatShowdownName(pokemon.nature)} Nature`);
  }

  const ivLine = formatShowdownStats("IVs", pokemon.ivs, 31);

  if (ivLine) {
    lines.push(ivLine);
  }

  pokemon.moves.filter(Boolean).forEach((move) => {
    lines.push(`- ${formatShowdownName(move)}`);
  });

  return lines.join("\n");
}

function formatShowdownStats(label, statObject, defaultValue) {
  const stats = [
    ["hp", "HP"],
    ["attack", "Atk"],
    ["defense", "Def"],
    ["specialAttack", "SpA"],
    ["specialDefense", "SpD"],
    ["speed", "Spe"],
  ];

  const values = stats
    .map(([property, abbreviation]) => {
      const value = Number(statObject[property]);

      if (!Number.isFinite(value) || value === defaultValue) {
        return null;
      }

      return `${value} ${abbreviation}`;
    })
    .filter(Boolean);

  return values.length ? `${label}: ${values.join(" / ")}` : "";
}

function formatShowdownName(value) {
  return String(value)
    .trim()
    .split("-")
    .filter(Boolean)
    .map((word) => {
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

const STAT_ABBREVIATIONS = {
  attack: "Atk",
  defense: "Def",
  "special-attack": "SpA",
  "special-defense": "SpD",
  speed: "Spe",
};

// Each entry is [raised stat, lowered stat]. Neutral natures are omitted.
const NATURE_STAT_EFFECTS = {
  lonely: ["attack", "defense"],
  brave: ["attack", "speed"],
  adamant: ["attack", "special-attack"],
  naughty: ["attack", "special-defense"],
  bold: ["defense", "attack"],
  relaxed: ["defense", "speed"],
  impish: ["defense", "special-attack"],
  lax: ["defense", "special-defense"],
  timid: ["speed", "attack"],
  hasty: ["speed", "defense"],
  jolly: ["speed", "special-attack"],
  naive: ["speed", "special-defense"],
  modest: ["special-attack", "attack"],
  mild: ["special-attack", "defense"],
  quiet: ["special-attack", "speed"],
  rash: ["special-attack", "special-defense"],
  calm: ["special-defense", "attack"],
  gentle: ["special-defense", "defense"],
  sassy: ["special-defense", "speed"],
  careful: ["special-defense", "special-attack"],
};

function populateSelect(select, values, placeholder, selectedValue) {
  if (!select) {
    return;
  }

  const placeholderOption = document.createElement("option");

  placeholderOption.value = "";
  placeholderOption.textContent = placeholder;

  const fragment = document.createDocumentFragment();

  fragment.appendChild(placeholderOption);

  [...values]
    .sort((firstValue, secondValue) => firstValue.localeCompare(secondValue))
    .forEach((value) => {
      const option = document.createElement("option");

      option.value = value;
      option.textContent = formatPokemonName(value);
      option.selected = value === selectedValue;

      fragment.appendChild(option);
    });

  select.replaceChildren(fragment);
}

function getPokemonIdFromUrl(url) {
  const urlParts = url.split("/").filter(Boolean);
  const id = Number(urlParts.at(-1));

  return Number.isInteger(id) ? id : null;
}

/*
 * A form shares its species' national dex number, which PokéAPI exposes via
 * the species URL. List entries (no species yet) fall back to their id; that
 * is only reached for default forms, where the two are equal.
 */
function getNationalDexNumber(pokemon) {
  return pokemon.species
    ? getPokemonIdFromUrl(pokemon.species.url) ?? pokemon.id
    : pokemon.id;
}

/*
 * The item a Pokémon must hold to exist in that form (a Mega Stone or a
 * Primal orb), or null when the item is the player's choice.
 */
function getRequiredItem(pokemonName) {
  return MEGA_STONES[pokemonName] ?? null;
}

function formatDexNumber(dexNumber) {
  return `#${String(dexNumber).padStart(4, "0")}`;
}

function normalizeSearchQuery(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.\s_]/g, "-");
}

function normalizePokemonName(value) {
  return value.toLowerCase().replace(/[.\s_]/g, "-");
}

function formatPokemonName(name) {
  return name
    .split("-")
    .map((word) => {
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function clampNumber(value, minimum, maximum) {
  const parsedValue = Number.parseInt(value, 10);

  if (Number.isNaN(parsedValue)) {
    return minimum;
  }

  return Math.min(maximum, Math.max(minimum, parsedValue));
}

function calculateTotalEvs(evs) {
  return Object.values(evs).reduce(
    (total, value) => total + Number(value || 0),
    0,
  );
}

// console.log("Initial team:", window.BRYMON_INITIAL_TEAM);
// console.log("Editing:", window.BRYMON_IS_EDITING);
