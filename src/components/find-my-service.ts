import { LitElement, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import "@arcgis/map-components/dist/components/arcgis-search";
import "@arcgis/map-components/dist/components/arcgis-feature";

import Portal from "@arcgis/core/portal/Portal";
import type PortalItem from "@arcgis/core/portal/PortalItem";
import Collection from "@arcgis/core/core/Collection";
import type FeatureSet from "@arcgis/core/rest/support/FeatureSet";
import type FeatureLayer from "@arcgis/core/layers/FeatureLayer";

import LocatorSearchSource from "@arcgis/core/widgets/Search/LocatorSearchSource";
import WebMap from "@arcgis/core/WebMap";
import { repeat } from "lit/directives/repeat.js";
import type Graphic from "@arcgis/core/Graphic";
import type Layer from "@arcgis/core/layers/Layer";
import { when } from "lit/directives/when.js";
import type Geometry from "@arcgis/core/geometry/Geometry";

export interface SectionLayer {
  title: string;
  features: Graphic[];
}

export interface Section {
  title: string;
  layers: SectionLayer[];
  webMap: WebMap;
}

@customElement("find-my-service")
export class FindMyService extends LitElement {
  createRenderRoot() {
    return this;
  }

  @property({ type: String }) groupId = "a8acaca3d4514d40bc7f302a8db291fb";
  @property({ type: Boolean }) council = false;
  @property({ type: String }) categories?: string;
  @property({ type: String }) layers?: string;

  @state() protected _sections: Section[] = [];
  @state() protected _councilInfo?: Graphic;
  @state() protected _maps: WebMap[] = [];

  sources: Collection<LocatorSearchSource> = new Collection([
    new LocatorSearchSource({
      url: "https://maps.raleighnc.gov/arcgis/rest/services/Locators/FindMyService/GeocodeServer",
      placeholder: "Enter your address",
    }),
  ]);

  protected async firstUpdated() {
    const items = await this._loadGroup();
    this._maps = await this._loadMaps(items);
  }

  private _handleSearchComplete = (event: CustomEvent) => {
    if (event.detail.results && event.detail.results.length) {
      if (event.detail.results[0].results.length && this._maps.length) {
        if (event.detail.results[0].results[0].feature.geometry)
          this._searchMapLayers(
            event.detail.results[0].results[0].feature.geometry,
          );
      }
    }
  };

  private _loadGroup = async () => {
    const portal = new Portal();
    const results = await portal.queryGroups({
      query: `id: ${this.groupId}`,
      sortField: "title",
    });
    if (results.results.length) {
      const group = results.results[0];
      const items = await group.queryItems({
        query: "type: map",
        sortField: "title",
      });
      return items.results ?? [];
    }
  };

  private _loadMaps = async (items: (PortalItem | undefined)[] = []) => {
    const promises = items
      .filter((item): item is PortalItem => !!item?.id)
      .map((item) =>
        new WebMap({ portalItem: { id: item.id } })
          .loadAll()
          .catch((reason) => {
            console.error("Failed to load map", reason);
            return undefined;
          }),
      );

    const allMaps = await Promise.all(promises);
    return allMaps.filter(
      (map): map is WebMap =>
        map !== undefined &&
        (this.categories
          ? this.categories.includes(map.portalItem?.title || "")
          : true),
    );
  };

  private _searchMapLayers = async (point: Geometry) => {
    this._councilInfo = undefined;
    const layerConfig = this.layers?.split(",") ?? [];

    const mapPromises = this._maps.map(async (map) => {
      console.log("searching map", map.portalItem?.title);
      const mapLayers = map.layers.map((layer) => layer.title);

      if (layerConfig.length && !layerConfig.some((lc) => mapLayers.includes(lc))) {
        return null;
      }
      console.log(map.portalItem?.title);
      const layerPromises: {
        layer: FeatureLayer;
        promise: Promise<FeatureSet>;
      }[] = [];

      map.layers.forEach((layer: Layer) => {
        console.log("checking layer", layer.title);
        if (layerConfig.length && !layerConfig.includes(layer.title ?? "")) return;
        //if (layer.type === "feature" && (!this.layers || this.layers.split(',').includes(layer.title ?? ''))) {

        if (layer.type === "feature") {
          const featureLayer = layer as FeatureLayer;
          layerPromises.push({
            layer: featureLayer,
            promise: featureLayer.queryFeatures({
              geometry: point,
              outFields: ["*"],
            }),
          });
        }
      });
      const results = await Promise.all(layerPromises.map((lp) => lp.promise));
      console.log("results", results);
      if (!map.portalItem?.title) return null;
      const section: Section = {
        title: map.portalItem.title,
        layers: [],
        webMap: map,
      };
      let councilInfo: Graphic | undefined;
      results.forEach((featureSet: FeatureSet, idx: number) => {
        if (
          featureSet.features.length === 0 ||
          !featureSet.features[0].layer ||
          map.layers.length === 0
        )
          return;
        let layer = layerPromises[idx].layer;
        if (layer?.type !== "feature") return;
        layer = layer as FeatureLayer;
        let title = featureSet.features.length
          ? featureSet.features[0].layer.title
          : "";
        if (!title) return;
        if (featureSet.features.length) {
          section.layers.push({
            title: title,
            features: featureSet.features,
          });
          if (/council/i.test(title)) {
            councilInfo = featureSet.features[0];
          }
        } else {
          title = layer.title;
          section.layers.push({
            title: title as string,
            features: [],
          });
        }
      });
      return { section, councilInfo };
    });

    const results = await Promise.all(mapPromises);
    const sections: Section[] = [];
    for (const res of results) {
      if (res) {
        sections.push(res.section);
        if (res.councilInfo) {
          this._councilInfo = res.councilInfo;
        }
      }
    }
    this.updateComplete.then(() => {
      this._sections = sections;
    });
  };

  render() {
    return html`
      <div
        class="find-my-service t-sky o-layout-v-inset--tight o-layout-h-inset"
      >
        <style>
          arcgis-search {
            width: 100% !important;
            display: block;
            margin-bottom: 1em;
            font-size: 14px;
            font-weight: 400;
          }
        </style>
        <arcgis-search
          .includeDefaultSourcesDisabled=${true}
          .sources=${this.sources}
          @arcgisSearchComplete=${this._handleSearchComplete}
          icon="none"
          @arcgisSearchClear=${() => {
            
            this._sections = [];
            this._councilInfo = undefined;
          }}
        ></arcgis-search>

        <div class="o-layout-sidebar-after o-layout-sidebar-after--tight">
          ${when(
            this._councilInfo,
            () =>
              html`<arcgis-feature .graphic=${this._councilInfo}>
                <style>
                  arcgis-feature {
                    --calcite-color-foreground-1: transparent;
                    --calcite-font-weight-medium: 600;
                    --calcite-color-text-1: var(--heading-color-secondary);
                    --calcite-font-family: "Typold W05", sans-serif;
                  }
                </style>
              </arcgis-feature>`,
          )}

          <ol
            class="o-layout-grid o-layout-grid--3 o-layout-sidebar-after__primary"
          >
            ${repeat(
              this._sections.filter(
                (section) =>
                  !this.categories ||
                  !this.categories.split(",")?.length ||
                  this.categories.split(",").includes(section.title),
              ),
              (section) => section.title,
              (section) => html`
                <li class="section">
                  <div>
                    <h3>${section.title}</h3>
                    <div>
                      ${section.layers.length === 0
                        ? html`<p>Service not available</p>`
                        : repeat(
                            section.layers,
                            (layer) => `${section.title}-${layer.title}`,
                            (layer) =>
                              repeat(
                                layer.features,
                                (feature) =>
                                  feature.attributes?.OBJECTID ??
                                  crypto.randomUUID(),
                                (feature) =>
                                  !layer.title.toLowerCase().includes("council")
                                    ? html`<arcgis-feature .graphic=${feature}>
                                        <style>
                                          arcgis-feature {
                                            --calcite-color-foreground-1: transparent;
                                          }
                                        </style>
                                      </arcgis-feature>`
                                    : html``,
                              ),
                          )}
                    </div>
                  </div>
                </li>
              `,
            )}
          </ol>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "find-my-service": FindMyService;
  }
}
