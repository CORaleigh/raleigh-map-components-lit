import { LitElement, css, html } from "lit";
import { customElement, property } from "lit/decorators.js";
import "@arcgis/map-components/dist/components/arcgis-map";
import "@arcgis/map-components/dist/components/arcgis-legend";

import "@esri/calcite-components/components/calcite-shell";
import "@esri/calcite-components/components/calcite-shell-panel";

import Layer from "@arcgis/core/layers/Layer";
import type FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import type Field from "@arcgis/core/layers/support/Field";
import type FeatureLayerView from "@arcgis/core/views/layers/FeatureLayerView";
import FeatureFilter from "@arcgis/core/layers/support/FeatureFilter";
import Extent from "@arcgis/core/geometry/Extent";

/**
 * An example element.
 *
 * @slot - This element has a slot
 * @csspart button - The button
 */
@customElement("closure-map")
export class WebMap extends LitElement {
  createRenderRoot() {
    return this;
  }
  @property({ type: String, attribute: "map-id" }) mapId = "";
  @property({ type: String, attribute: "project" }) project = "";

  private _onArcGISViewReadyChange = async (
    event: HTMLArcgisMapElement["arcgisViewReadyChange"],
  ) => {
    const view = event.target.view;
    const map = event.target.map;
    if (!view || !map) return;
    if (this.project === "") {
      console.log("project not set");
      return;
    }
    const layers = map.allLayers.filter((layer: Layer) =>
      ["Blocks", "Closures", "Detours"].includes(layer.title ?? ""),
    );
    const extents = await Promise.all(
      layers.map(async (layer: Layer) => {
        if (layer.type !== "feature") {
          console.error(`layer ${layer.title} is not a feature layer`);
          return undefined;
        }
        const layerView = (await event.target.whenLayerView(
          layer,
        )) as FeatureLayerView;
        const field = (layer as FeatureLayer).fields.find(
          (field: Field) => field.name === "description",
        );
        if (!field) {
          console.error(`layer ${layer.title} does not have description field`);
          return undefined;
        }

        layerView.filter = new FeatureFilter({
          where: `description like '%${this.project}%'`,
        });
        const extent = await (layer as FeatureLayer).queryExtent({
          where: `description like '%${this.project}%'`,
        });

        return extent.extent;
      }) ?? [],
    );
    console.log(extents);
    const filteredExtents = extents.filter((e): e is Extent => e != null);

    if (filteredExtents.length === 0) {
      console.warn("No extents found for project", this.project);
      return;
    }

    const projectExtent = filteredExtents.reduce((acc, extent) =>
      acc.union(extent),
    );

    try {
      await view.goTo(projectExtent.expand(1.5));
      console.log("goTo completed");
    } catch (e) {
      console.error("goTo failed", e);
    }
  };
  render() {
    return html` <calcite-shell
      content-behind
      style="width:100vw;height:100vh;display:flex;"
      ><calcite-shell-panel slot="panel-end" display-mode="float"
        ><arcgis-legend
          reference-element="main-map"
        ></arcgis-legend></calcite-shell-panel
      ><arcgis-map
        id="main-map"
        item-id=${this.mapId}
        @arcgisViewReadyChange=${this._onArcGISViewReadyChange}
      >
      </arcgis-map>
    </calcite-shell>`;
  }
  static styles = css`
    :host {
      width: 100vw;
      height: 100vh;
    }
    arcgis-map,
    arcgis-scene {
      width: 100vw;
      height: 100vh;
    }

    arcgis-legend {
      width: 100vw;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "closure-map": WebMap;
  }
}
