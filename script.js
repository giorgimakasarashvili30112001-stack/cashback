import { fetchOffers } from "./fetch-offers.js";

const STANDARD_PRODUCT_CODES = ["SCHOOL_CARD", "TEACHER_CARD", "STUDENTS", "PLUS", "SUPER_PLUS"];
const OTHER_PRODUCT_CODE = "ყველასთვის";
const HIDDEN_TBC_PRODUCT_CODES = new Set(["wm", "ემიგრანტებისთვის", "კონცეპტის პარტნიორები"]);
const INITIAL_CARD_LIMIT = 8;
const GEORGIAN_TO_LATIN = {
  ა: "a", ბ: "b", გ: "g", დ: "d", ე: "e", ვ: "v", ზ: "z", თ: "t", ი: "i",
  კ: "k", ლ: "l", მ: "m", ნ: "n", ო: "o", პ: "p", ჟ: "zh", რ: "r", ს: "s",
  ტ: "t", უ: "u", ფ: "p", ქ: "k", ღ: "gh", ყ: "q", შ: "sh", ჩ: "ch",
  ც: "ts", ძ: "dz", წ: "ts", ჭ: "ch", ხ: "kh", ჯ: "j", ჰ: "h",
};

function createOfferCard(offer, showBadges = true, showCampaignBadges = false) {
  const item = document.createElement("li");
  item.className = "product-card";

  const link = document.createElement("a");
  link.className = "product-link";
  const bank = String(offer.bank || "").trim().toLowerCase();
  const linkBase = bank === "bog"
    ? "https://bankofgeorgia.ge/ka/offers-hub/details"
    : bank === "tbc"
      ? "https://tbcbank.ge/ka/offers/all-offers"
      : "https://example.com";
  link.href = `${linkBase}/${encodeURIComponent(offer.campaignId)}`;
  link.target = "_blank";

  let offerPeriodBadge;
  if (offer.startDate && offer.endDate) {
    offerPeriodBadge = document.createElement("span");
    offerPeriodBadge.className = "product-badge product-badge--offer-period";
    offerPeriodBadge.textContent = `${offer.startDate.replace(/-/g, ".")} - ${offer.endDate.replace(/-/g, ".")}`;
  }

  const badges = document.createElement("div");
  badges.className = "product-badges";

  const productCodesValue = offer.productCodes ? String(offer.productCodes) : "";
  const normalizedProductCodes = productCodesValue.toLowerCase();
  if (
    productCodesValue &&
    !isTbcConceptOffer(offer) &&
    !normalizedProductCodes.includes("solo") &&
    !normalizedProductCodes.includes("amex")
  ) {
    const isTbcOffer = isBankOffer(offer, "tbc");
    const productCodeValues = isTbcOffer
      ? productCodesValue.split(";").map((productCode) => productCode.trim()).filter(Boolean)
      : productCodesValue.includes(";") ? [] : [productCodesValue];

    for (const productCode of productCodeValues) {
      if (
        productCode === "ექსპატები" ||
        productCode === "კონცეპტი" ||
        (isTbcOffer && HIDDEN_TBC_PRODUCT_CODES.has(productCode.toLocaleLowerCase()))
      ) {
        continue;
      }

      const productCodeBadge = document.createElement("span");
      productCodeBadge.className = "product-badge";
      productCodeBadge.textContent = productCode;
      badges.appendChild(productCodeBadge);
    }
  }

  if (showCampaignBadges) {
    const campaignBadges = [];
    if (isTbcConceptOffer(offer)) {
      campaignBadges.push("CONCEPT");
    }
    if (isSoloCampaign(offer)) {
      campaignBadges.push("SOLO");
    }
    if (isAmexOffer(offer)) {
      campaignBadges.push("AMEX");
    }

    for (const campaignBadge of campaignBadges) {
      const badge = document.createElement("span");
      badge.className = "product-badge";
      badge.textContent = campaignBadge;
      badges.appendChild(badge);
    }
  }

  const details = document.createElement("div");
  details.className = "product-details";

  if (showBadges && offerPeriodBadge) {
    details.appendChild(offerPeriodBadge);
  }

  const copy = document.createElement("div");
  copy.className = "product-copy";

  const title = document.createElement("h3");
  title.className = "product-title";
  title.textContent = offer.title ? String(offer.title) : "Untitled offer";
  copy.appendChild(title);

  if (offer.shortDesc) {
    const subtitle = document.createElement("p");
    subtitle.className = "product-subtitle";
    subtitle.textContent = String(offer.shortDesc);
    copy.appendChild(subtitle);
  }

  details.appendChild(copy);

  if (showBadges && badges.childElementCount > 0) {
    details.appendChild(badges);
  }

  link.appendChild(details);
  item.appendChild(link);
  return item;
}

function isSoloCampaign(offer) {
  const value = offer.soloCampaign;
  return value === true || (typeof value === "string" && value.trim().toLowerCase() === "true");
}

function isAmexOffer(offer) {
  return offer.productCodes === "AMEX";
}

function isBankOffer(offer, bank) {
  return String(offer.bank || "").trim().toLowerCase() === bank;
}

function isFutureStartDate(offer) {
  const startDate = String(offer.startDate || "").trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate);
  if (!match) {
    return false;
  }

  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date > today;
}

function getProductCodes(offer) {
  return String(offer.productCodes || "")
    .split(";")
    .map((productCode) => productCode.trim())
    .filter(Boolean);
}

function isTbcConceptOffer(offer) {
  const productCodes = getProductCodes(offer);
  return isBankOffer(offer, "tbc") &&
    productCodes.includes("კონცეპტი") &&
    !productCodes.includes("ყველასთვის");
}

function isBogOtherProductCode(offer) {
  const productCode = String(offer.productCodes || "").trim();
  const normalizedProductCode = productCode.toLocaleUpperCase();
  return normalizedProductCode.includes("VISA") ||
    normalizedProductCode.includes("MASTERCARD");
}

function normalizeSearchText(value) {
  return String(value || "")
    .trim()
    .toLocaleLowerCase()
    .replace(/[\u10D0-\u10F0]/g, (letter) => GEORGIAN_TO_LATIN[letter]);
}

function filterOffersBySearch(offers, searchText) {
  const normalizedSearchText = normalizeSearchText(searchText);
  return normalizedSearchText
    ? offers.filter((offer) =>
        normalizeSearchText(`${offer.title || ""} ${offer.shortDesc || ""}`)
          .includes(normalizedSearchText),
      )
    : offers;
}

function renderOfferCards(container, offers, showBadges = true, showCampaignBadges = false) {
  container.replaceChildren();
  container.setAttribute("aria-busy", "false");
  container.parentElement.querySelector(".offers-loading")?.remove();
  for (const offer of offers) {
    container.appendChild(createOfferCard(offer, showBadges, showCampaignBadges));
  }
}

function createSectionRenderer(
  container,
  title,
  dialog,
  dialogTitle,
  dialogCards,
  showBadges = true,
  showCampaignBadges = false,
) {
  const showMoreButton = document.createElement("button");
  showMoreButton.type = "button";
  showMoreButton.className = "show-more-button";
  showMoreButton.textContent = "მეტი";
  showMoreButton.hidden = true;
  container.insertAdjacentElement("afterend", showMoreButton);

  let currentOffers = [];
  showMoreButton.addEventListener("click", () => {
    dialogTitle.textContent = title;
    dialog.classList.toggle("offers-dialog--tbc", container.closest("#TBC") !== null);
    renderOfferCards(dialogCards, currentOffers, showBadges, showCampaignBadges);
    dialog.showModal();
  });

  return (offers) => {
    currentOffers = offers;
    renderOfferCards(
      container,
      offers.slice(0, INITIAL_CARD_LIMIT),
      showBadges,
      showCampaignBadges,
    );
    showMoreButton.hidden = offers.length <= INITIAL_CARD_LIMIT;
  };
}

function waitForDocumentReady() {
  if (document.readyState !== "loading") {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    document.addEventListener("DOMContentLoaded", resolve, { once: true });
  });
}

async function loadOffers() {
  const bankContainers = [];

  try {
    const [offersResult] = await Promise.allSettled([
      fetchOffers(),
      waitForDocumentReady(),
    ]);
    bankContainers.push(...document.querySelectorAll(".bog-container[data-bank]"));
    if (offersResult.status === "rejected") {
      throw offersResult.reason;
    }

    const offers = offersResult.value;
    const searchInput = document.getElementById("offer-title-search-input");
    const offersDialog = document.getElementById("offers-dialog");
    const offersDialogTitle = document.getElementById("offers-dialog-title");
    const offersDialogCards = document.getElementById("offers-dialog-cards");
    const offersDialogClose = document.getElementById("offers-dialog-close");

    if (!searchInput || !(offersDialog instanceof HTMLDialogElement) ||
      !(offersDialogTitle instanceof HTMLElement) ||
      !(offersDialogCards instanceof HTMLElement) ||
      !(offersDialogClose instanceof HTMLButtonElement)) {
      throw new Error("Could not find the offer search or dialog elements.");
    }

    let searchText = "";
    const renderBankOffers = [];
    offersDialogClose.addEventListener("click", () => offersDialog.close());
    offersDialog.addEventListener("click", (event) => {
      if (event.target === offersDialog) {
        offersDialog.close();
      }
    });
    searchInput.addEventListener("input", () => {
      searchText = searchInput.value;
      for (const renderOffers of renderBankOffers) {
        renderOffers();
      }
    });

    for (const bankContainer of bankContainers) {
      const bank = bankContainer.dataset.bank;
      const productCodeFilters = bankContainer.querySelector(".product-code-filters");
      const offersContainer = bankContainer.querySelector(".regular-offers");
      const upcomingOffersContainer = bankContainer.querySelector(".upcoming-offers");
      const soloOffersContainer = bankContainer.querySelector(".solo-offers");
      const amexOffersContainer = bankContainer.querySelector(".amex-offers");
      const partnerOffersContainer = bankContainer.querySelector(".partner-offers");

      if (!productCodeFilters || !offersContainer || !upcomingOffersContainer || !soloOffersContainer ||
        !amexOffersContainer || (bank === "tbc" && !partnerOffersContainer)) {
        throw new Error(`Could not find the offer section containers for ${bank}.`);
      }

      const bankOffers = offers.filter((offer) => isBankOffer(offer, bank));
      const futureOffers = [];
      const nonFutureOffers = [];
      for (const offer of bankOffers) {
        if (isFutureStartDate(offer)) {
          futureOffers.push(offer);
        } else {
          nonFutureOffers.push(offer);
        }
      }
      const partnerOffers = bank === "tbc"
        ? []
        : [];
      const otherOffers = bank === "tbc"
        ? nonFutureOffers.filter((offer) => offer.endDate !== null)
        : nonFutureOffers;
      const regularOffers = otherOffers.filter(
        (offer) =>
          !isSoloCampaign(offer) &&
          !isAmexOffer(offer) &&
          !isTbcConceptOffer(offer),
      );
      const soloOffers = otherOffers.filter(
        (offer) => isSoloCampaign(offer) || isTbcConceptOffer(offer),
      );
      const amexOffers = bank === "tbc" ? [] : otherOffers.filter(isAmexOffer);
      const productCodeFilterValues = bank === "tbc"
        ? Array.from(new Set(regularOffers.flatMap(getProductCodes)))
            .filter((productCode) =>
              productCode !== "ექსპატები" &&
              productCode !== "კონცეპტი" &&
              !HIDDEN_TBC_PRODUCT_CODES.has(productCode.toLocaleLowerCase()),
            )
            .sort((a, b) => a.localeCompare(b))
        : [...STANDARD_PRODUCT_CODES, OTHER_PRODUCT_CODE];

      const filterButtons = new Map();
      const selectedProductCodes = new Set();
      const renderRegularOffers = createSectionRenderer(
        offersContainer,
        `${bank.toUpperCase()} Offers`,
        offersDialog,
        offersDialogTitle,
        offersDialogCards,
      );
      const renderUpcomingOffers = upcomingOffersContainer
        ? createSectionRenderer(
            upcomingOffersContainer,
            "მალე",
            offersDialog,
            offersDialogTitle,
            offersDialogCards,
            true,
            true,
          )
        : null;
      const renderSoloOffers = createSectionRenderer(
        soloOffersContainer,
        bank === "tbc" ? "TBC CONCEPT" : "BOG SOLO",
        offersDialog,
        offersDialogTitle,
        offersDialogCards,
      );
      const renderAmexOffers = bank === "tbc"
        ? null
        : createSectionRenderer(
            amexOffersContainer,
            "BOG AMEX",
            offersDialog,
            offersDialogTitle,
            offersDialogCards,
          );
      const renderPartnerOffers = bank === "tbc"
        ? null
        : partnerOffersContainer
          ? createSectionRenderer(
              partnerOffersContainer,
              "TBC ერთგული პარტნიორი",
              offersDialog,
              offersDialogTitle,
              offersDialogCards,
              false,
            )
          : null;
      const renderOffers = () => {
        const filteredOffers = selectedProductCodes.size > 0
          ? regularOffers.filter((offer) =>
              (bank === "bog" &&
                selectedProductCodes.has(OTHER_PRODUCT_CODE) &&
                isBogOtherProductCode(offer)) ||
                getProductCodes(offer).some((code) => selectedProductCodes.has(code)),
            )
          : regularOffers;

        if (renderUpcomingOffers) {
          renderUpcomingOffers(filterOffersBySearch(futureOffers, searchText));
        }
        renderRegularOffers(filterOffersBySearch(filteredOffers, searchText));
        renderSoloOffers(filterOffersBySearch(soloOffers, searchText));
        if (renderAmexOffers) {
          renderAmexOffers(filterOffersBySearch(amexOffers, searchText));
        }
        if (renderPartnerOffers) {
          renderPartnerOffers(filterOffersBySearch(partnerOffers, searchText));
        }
      };

      for (const productCode of productCodeFilterValues) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "product-code-filter";
        button.textContent = productCode;
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
          if (selectedProductCodes.has(productCode)) {
            selectedProductCodes.delete(productCode);
          } else {
            selectedProductCodes.add(productCode);
          }

          for (const [filterValue, filterButton] of filterButtons) {
            filterButton.setAttribute(
              "aria-pressed",
              String(selectedProductCodes.has(filterValue)),
            );
          }

          renderOffers();
        });

        filterButtons.set(productCode, button);
        productCodeFilters.appendChild(button);
      }

      renderBankOffers.push(renderOffers);
      renderOffers();
    }
  } catch (error) {
    console.error("Could not fetch offers:", error);
    for (const bankContainer of bankContainers) {
      for (const offerList of bankContainer.querySelectorAll(".product-grid")) {
        offerList.setAttribute("aria-busy", "false");
        offerList.parentElement.querySelector(".offers-loading")?.remove();
      }

      const offersContainer = bankContainer.querySelector(".regular-offers");
      if (offersContainer) {
        offersContainer.textContent = "Could not load offer titles. Check the console for details.";
      }
    }
  }
}

loadOffers();