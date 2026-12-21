import { fetchOffers } from "./fetch-offers.js";

// const PRODUCT_IMAGE_URL = "https://modernsolution.s3.eu-central-1.amazonaws.com/articles/1772046926612-cashback.jpg";
const PRODUCT_IMAGE_URL = "https://placehold.co/600x400?text=No Image";
const STANDARD_PRODUCT_CODES = ["SCHOOL_CARD", "TEACHER_CARD", "STUDENTS", "PLUS", "SUPER_PLUS"];
const OTHER_PRODUCT_CODE = "ყველასთვის";
const HIDDEN_TBC_PRODUCT_CODES = new Set(["wm", "ემიგრანტებისთვის", "კონცეპტის პარტნიორები"]);
const INITIAL_CARD_LIMIT = 10;
const GEORGIAN_TO_LATIN = {
  ა: "a", ბ: "b", გ: "g", დ: "d", ე: "e", ვ: "v", ზ: "z", თ: "t", ი: "i",
  კ: "k", ლ: "l", მ: "m", ნ: "n", ო: "o", პ: "p", ჟ: "zh", რ: "r", ს: "s",
  ტ: "t", უ: "u", ფ: "p", ქ: "k", ღ: "gh", ყ: "q", შ: "sh", ჩ: "ch",
  ც: "ts", ძ: "dz", წ: "ts", ჭ: "ch", ხ: "kh", ჯ: "j", ჰ: "h",
};

function createOfferCard(offer, showBadges = true) {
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

  const imageContainer = document.createElement("div");
  imageContainer.className = "product-image";

  const image = document.createElement("img");
  const imageUrl = String(offer.imgUrl || "").trim();
  image.src = imageUrl || PRODUCT_IMAGE_URL;
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  imageContainer.appendChild(image);

  const badges = document.createElement("div");
  badges.className = "product-badges";

  if (offer.startDate && offer.endDate) {
    const period = document.createElement("span");
    period.className = "product-badge product-badge--offer-period";
    period.textContent = `${offer.startDate.replace(/-/g, ".")} - ${offer.endDate.replace(/-/g, ".")}`;
    badges.appendChild(period);
  }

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

  if (showBadges && badges.childElementCount > 0) {
    imageContainer.appendChild(badges);
  }

  const details = document.createElement("div");
  details.className = "product-details";

  const title = document.createElement("h3");
  title.className = "product-title";
  title.textContent = offer.title ? String(offer.title) : "Untitled offer";
  details.appendChild(title);

  if (offer.shortDesc) {
    const subtitle = document.createElement("p");
    subtitle.className = "product-subtitle";
    subtitle.textContent = String(offer.shortDesc);
    details.appendChild(subtitle);
  }

  link.append(imageContainer, details);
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

function sortOffersByIdDescending(offers) {
  return [...offers].sort((left, right) => {
    const leftId = Number(left.ID ?? left.id);
    const rightId = Number(right.ID ?? right.id);

    if (Number.isFinite(leftId) && Number.isFinite(rightId)) {
      return rightId - leftId;
    }

    return String(right.ID ?? right.id ?? "").localeCompare(String(left.ID ?? left.id ?? ""), undefined, {
      numeric: true,
    });
  });
}

function renderOfferCards(container, offers, showBadges = true) {
  container.replaceChildren();
  for (const offer of offers) {
    container.appendChild(createOfferCard(offer, showBadges));
  }
}

function releaseInitialLayoutReserve() {
  for (const container of document.querySelectorAll(".initial-layout-reserve")) {
    container.classList.remove("initial-layout-reserve");
  }
}

function createSectionRenderer(container, title, dialog, dialogTitle, dialogCards, showBadges = true) {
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
    renderOfferCards(dialogCards, currentOffers, showBadges);
    dialog.showModal();
  });

  return (offers) => {
    currentOffers = offers;
    renderOfferCards(container, offers.slice(0, INITIAL_CARD_LIMIT), showBadges);
    showMoreButton.hidden = offers.length <= INITIAL_CARD_LIMIT;
  };
}

async function loadOffers() {
  const bankContainers = Array.from(document.querySelectorAll(".bog-container[data-bank]"));
  const searchInput = document.getElementById("offer-title-search-input");
  const offersDialog = document.getElementById("offers-dialog");
  const offersDialogTitle = document.getElementById("offers-dialog-title");
  const offersDialogCards = document.getElementById("offers-dialog-cards");
  const offersDialogClose = document.getElementById("offers-dialog-close");

  try {
    const offers = sortOffersByIdDescending(await fetchOffers());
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
      releaseInitialLayoutReserve();
      searchText = searchInput.value;
      for (const renderOffers of renderBankOffers) {
        renderOffers();
      }
    });

    for (const bankContainer of bankContainers) {
      const bank = bankContainer.dataset.bank;
      const productCodeFilters = bankContainer.querySelector(".product-code-filters");
      const offersContainer = bankContainer.querySelector(".regular-offers");
      const soloOffersContainer = bankContainer.querySelector(".solo-offers");
      const amexOffersContainer = bankContainer.querySelector(".amex-offers");
      const partnerOffersContainer = bankContainer.querySelector(".partner-offers");

      if (!productCodeFilters || !offersContainer || !soloOffersContainer || !amexOffersContainer ||
        (bank === "tbc" && !partnerOffersContainer)) {
        throw new Error(`Could not find the offer section containers for ${bank}.`);
      }

      const bankOffers = offers.filter((offer) => isBankOffer(offer, bank));
      const partnerOffers = bank === "tbc"
        ? bankOffers.filter((offer) => offer.endDate === null)
        : [];
      const otherOffers = bank === "tbc"
        ? bankOffers.filter((offer) => offer.endDate !== null)
        : bankOffers;
      const regularOffers = otherOffers.filter(
        (offer) =>
          !isSoloCampaign(offer) &&
          !isAmexOffer(offer) &&
          !isTbcConceptOffer(offer),
      );
      const soloOffers = otherOffers.filter(
        (offer) => isSoloCampaign(offer) || isTbcConceptOffer(offer),
      );
      const amexOffers = otherOffers.filter(isAmexOffer);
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
      const renderSoloOffers = createSectionRenderer(
        soloOffersContainer,
        bank === "tbc" ? "TBC CONCEPT" : "BOG SOLO",
        offersDialog,
        offersDialogTitle,
        offersDialogCards,
      );
      const renderAmexOffers = createSectionRenderer(
        amexOffersContainer,
        bank === "tbc" ? "TBC ერთგული" : "BOG AMEX",
        offersDialog,
        offersDialogTitle,
        offersDialogCards,
      );
      const renderPartnerOffers = partnerOffersContainer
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

        renderRegularOffers(filterOffersBySearch(filteredOffers, searchText));
        renderSoloOffers(filterOffersBySearch(soloOffers, searchText));
        renderAmexOffers(filterOffersBySearch(amexOffers, searchText));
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
          releaseInitialLayoutReserve();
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
      const offersContainer = bankContainer.querySelector(".regular-offers");
      if (offersContainer) {
        offersContainer.textContent = "Could not load offer titles. Check the console for details.";
      }
    }
  }
}

loadOffers();