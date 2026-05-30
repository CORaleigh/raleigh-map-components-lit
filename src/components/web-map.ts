import type { TargetedEvent } from "@arcgis/map-components";
import { LitElement, css, html } from "lit";
import { customElement, property, query } from "lit/decorators.js";
import "@arcgis/map-components/dist/components/arcgis-map";
import "@arcgis/map-components/dist/components/arcgis-scene";
import "@arcgis/map-components/dist/components/arcgis-search";
import "@arcgis/map-components/dist/components/arcgis-layer-list";
import "@arcgis/map-components/dist/components/arcgis-legend";
import "@arcgis/map-components/dist/components/arcgis-bookmarks";

import "@arcgis/map-components/dist/components/arcgis-expand";
import { ifDefined } from "lit/directives/if-defined.js";
import LocatorSearchSource from "@arcgis/core/widgets/Search/LocatorSearchSource";
import Collection from "@arcgis/core/core/Collection";
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol";
import type MapView from "@arcgis/core/views/MapView";
import type SceneView from "@arcgis/core/views/SceneView";
import type { GoToParameters } from "@arcgis/core/widgets/support/types";

/**
 * An example element.
 *
 * @slot - This element has a slot
 * @csspart button - The button
 */
@customElement("web-map")
export class WebMap extends LitElement {
  createRenderRoot() {
    return this;
  }

  /**
   * The map item ID
   */
  @property({ type: String, attribute: "map-id" })
  mapId = "";
  attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null
  ) {
    super.attributeChangedCallback?.(name, oldVal, newVal);

    if (name === "item-id" && newVal !== oldVal) {
      this.mapId = newVal ?? "";
    }
  }

  static get observedAttributes() {
    // include Lit's observed attributes + our alias
    return [...super.observedAttributes, "item-id"];
  }

  /**
   * Show search component
   */
  @property({ type: Boolean })
  scene = false;

  /**
   * Show search component
   */
  @property({ type: Boolean })
  search = false;

  /**
   * Show layer list component
   */
  @property({ type: Boolean, attribute: "layer-list" })
  layerList = false;

  /**
   * Show legend component
   */
  @property({ type: Boolean })
  legend = false;

  /**
   * Show legend component
   */
  @property({ type: Boolean })
  bookmarks = false;
  /**
   * address to search for
   */
  @property({ type: String })
  address: string = "";
  /**
   * zoom level to zoom to on search
   */
  @property({ type: Number, attribute: "search-zoom" })
  searchZoom: Number = 14;

  /**
   * show popup on search?
   */
  @property({ type: Boolean, attribute: "hide-search-popup" })
  hideSearchPopup: boolean = false;

  @property({ type: Boolean, attribute: "popup-disabled" })
  popupDisabled: boolean = false;

  /**
   * positions
   */
  @property({ type: String, attribute: "top-right" })
  topRight: String = "";
  @property({ type: String, attribute: "top-left" })
  topLeft: String = "";
  @property({ type: String, attribute: "bottom-right" })
  bottomRight: String = "";
  @property({ type: String, attribute: "bottom-left" })
  bottomLeft: String = "";

  /**
   * expandable components
   */
  @property({ type: String })
  expandable: String = "";

  /**
   * expanded components
   */
  @property({ type: String })
  collapsed: String = "";

  /**
   * make map static, disable user interactions
   */
  @property({ type: Boolean })
  static: boolean = false;

  @property({ type: String, reflect: true }) height = "500px";

  @query("arcgis-search")
  private arcgisSearch!: HTMLArcgisSearchElement;

  private _onArcGISViewReadyChange = (
    event: TargetedEvent<HTMLArcgisMapElement, void>
  ) => {
    console.log("ArcGIS view is ready:", event.detail);
    if (this.address !== "") {
      this.arcgisSearch.search(this.address);
    }
    if (this.static) {
      this.search = false;
      event.target.view.on("key-down", (event) => {
        const prohibitedKeys = ["+", "-", "Shift", "_", "="];
        const keyPressed = event.key;
        if (prohibitedKeys.indexOf(keyPressed) !== -1) {
          event.stopPropagation();
        }
      });
      event.target.view.on("mouse-wheel", (event) => {
        event.stopPropagation();
      });
      event.target.view.on("double-click", (event) => {
        event.stopPropagation();
      });
      event.target.view.on("double-click", ["Control"], (event) => {
        event.stopPropagation();
      });
      event.target.view.on("drag", (event) => {
        event.stopPropagation();
      });
      event.target.view.on("drag", ["Shift"], (event) => {
        event.stopPropagation();
      });
      event.target.view.on("drag", ["Shift", "Control"], (event) => {
        event.stopPropagation();
      });
      event.target.popupDisabled = true;
    }
  };

  private _searchGoToOverride = (
    view: MapView | SceneView,
    goToParameters: GoToParameters
  ) => {
    console.log("Search GoTo override:", view, goToParameters);
    const options = { ...goToParameters.options, zoom: this.searchZoom as number };
    console.log(this.searchZoom);
    return view.goTo(goToParameters.target, options);
  };

  private _getPosition = (component: string) => {
    return this.topRight.includes(component)
      ? "top-right"
      : this.topLeft.includes(component)
      ? "top-left"
      : this.bottomRight.includes(component)
      ? "bottom-right"
      : this.bottomLeft.includes(component)
      ? "bottom-left"
      : "top-right";
  };

  sources: Collection<LocatorSearchSource> = new Collection([
    new LocatorSearchSource({
      url: "https://maps.raleighnc.gov/arcgis/rest/services/Locators/Locator/GeocodeServer",
      placeholder: "Enter your address",
      singleLineFieldName: "SingleLine",
      resultSymbol: new SimpleMarkerSymbol({
        path:
          "M15.65,36.85c1.9,2.3,4.47,4.93,7.8,7.45c0.49,0.37,0.99,0.73,1.51,1.09c0.54-0.37,1.07-0.75,1.58-1.14" +
          "c10.44-7.92,15.7-18.63,15.7-24.62c0-8.93-6.84-16.3-15.56-17.13c-0.54-0.05-1.09-0.08-1.64-0.08l0,0l0,0l0,0l0,0" +
          "c-0.72,0-1.42,0.06-2.11,0.14c-8.5,1.05-15.1,8.3-15.1,17.07C7.81,24.34,10.89,31.09,15.65,36.85z M22.91,4.38" +
          "c0.69-0.1,1.39-0.16,2.11-0.16c0.56,0,1.1,0.03,1.65,0.09c7.73,0.83,13.77,7.38,13.77,15.33c0,5.71-5.17,15.99-15.42,23.54" +
          "C14.77,35.63,9.6,25.35,9.6,19.64C9.6,11.85,15.4,5.41,22.91,4.38z" +
          "M25.11,9.97c-5.67,0-10.29,4.62-10.29,10.29s4.62,10.29,10.29,10.29S35.4,25.93,35.4,20.26" +
          "S30.79,9.97,25.11,9.97z M25.11,28.61c-4.6,0-8.35-3.74-8.35-8.35s3.74-8.35,8.35-8.35s8.35,3.74,8.35,8.35S29.72,28.61,25.11,28.61",
        size: 24,
        color: [0, 0, 0, 1],
        outline: {
          color: [0, 0, 0, 1],
          width: "0.75px",
        },
        yoffset: 4,
      }),
    }),
  ]);

  private renderMapComponents() {
    return html`${this.search === true && this.static === false
      ? !this.expandable.includes("search")
        ? html`<arcgis-search
            slot=${this._getPosition("search")}
            .includeDefaultSourcesDisabled=${true}
            .sources=${this.sources}
            .goToOverride=${this._searchGoToOverride}
            .popupDisabled=${this.hideSearchPopup}
          ></arcgis-search>`
        : html`<arcgis-expand
            slot=${this._getPosition("search")}
            expanded=${ifDefined(
              !this.collapsed.includes("search") ? true : false
            )}
            label="Search"
            ><arcgis-search
              .includeDefaultSourcesDisabled=${true}
              .sources=${this.sources}
              .goToOverride=${this._searchGoToOverride}
              .popupDisabled=${this.hideSearchPopup}
            ></arcgis-search
          ></arcgis-expand>`
      : ``}
    ${this.layerList === true
      ? !this.expandable.includes("layer-list")
        ? html`<arcgis-layer-list
            slot=${this._getPosition("layer-list")}
          ></arcgis-layer-list>`
        : html`<arcgis-expand
            slot=${this._getPosition("layer-list")}
            expanded=${ifDefined(
              !this.collapsed.includes("layer-list") ? true : false
            )}
            label="Layers"
            ><arcgis-layer-list></arcgis-layer-list
          ></arcgis-expand>`
      : ``}
    ${this.legend === true
      ? !this.expandable.includes("legend")
        ? html`<arcgis-legend
            slot=${this._getPosition("legend")}
          ></arcgis-legend>`
        : html`<arcgis-expand
            slot=${this._getPosition("legend")}
            expanded=${ifDefined(
              !this.collapsed.includes("legend") ? true : false
            )}
            label="Legend"
            ><arcgis-legend
              slot=${this._getPosition("legend")}
            ></arcgis-legend
          ></arcgis-expand>`
      : ``}
    ${this.bookmarks === true
      ? !this.expandable.includes("bookmarks")
        ? html`<arcgis-bookmarks
            slot=${this._getPosition("bookmarks")}
          ></arcgis-bookmarks>`
        : html`<arcgis-expand
            slot=${this._getPosition("bookmarks")}
            expanded=${ifDefined(
              !this.collapsed.includes("bookmarks") ? true : false
            )}
            label="Bookmarks"
            ><arcgis-bookmarks></arcgis-bookmarks
          ></arcgis-expand>`
      : ``} `;
  }

  render() {
    return !this.scene
      ? html`
          <arcgis-map
            @arcgisViewReadyChange=${this._onArcGISViewReadyChange}
            item-id=${this.mapId}
            popup-disabled=${ifDefined(this.popupDisabled ? true : undefined)}
            style="height:${this.height};"
          >
            ${this.renderMapComponents()}
          </arcgis-map>
        `
      : html` <arcgis-scene
          @arcgisViewReadyChange=${this._onArcGISViewReadyChange}
          item-id=${this.mapId}
          popup-disabled=${ifDefined(this.popupDisabled ? true : undefined)}
          style="height:${this.height};"
        >
          ${this.renderMapComponents()}
        </arcgis-scene>`;
  }

  static styles = css`
    :host {
      width: 100vw;
      height: 100vh;
    }
    arcgis-map,
    arcgis-scene {
      width: 100vw;
    }

  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "web-map": WebMap;
  }
}
