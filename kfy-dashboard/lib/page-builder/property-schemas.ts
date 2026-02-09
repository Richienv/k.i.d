import type { PropertySchemaMap } from "./layer-types"

export const propertySchemas: PropertySchemaMap = {
  container: [
    {
      category: "Layout",
      properties: [
        {
          name: "display",
          type: "toggle",
          options: ["Stack", "Grid"],
          default: "Stack",
        },
        {
          name: "direction",
          type: "direction-picker",
          options: ["row", "column"],
          default: "column",
          showWhen: { display: "Stack" },
        },
        {
          name: "justifyContent",
          label: "Justify",
          type: "align-picker",
          options: ["start", "center", "end", "space-between"],
          default: "start",
        },
        {
          name: "alignItems",
          label: "Align",
          type: "align-picker",
          options: ["start", "center", "end", "stretch"],
          default: "stretch",
        },
        {
          name: "gap",
          type: "number-with-slider",
          unit: "px",
          min: 0,
          max: 100,
          default: 0,
        },
        {
          name: "padding",
          type: "spacing",
          default: { top: 0, right: 0, bottom: 0, left: 0 },
        },
      ],
    },
    {
      category: "Size",
      properties: [
        {
          name: "width",
          type: "dimension",
          options: ["px", "%", "vw", "auto"],
          default: { value: "auto", unit: "auto" },
        },
        {
          name: "height",
          type: "dimension",
          options: ["px", "vh", "auto"],
          default: { value: "auto", unit: "auto" },
        },
        {
          name: "minWidth",
          label: "Min W",
          type: "dimension",
          options: ["px", "%", "auto"],
          default: { value: "auto", unit: "auto" },
        },
        {
          name: "maxWidth",
          label: "Max W",
          type: "dimension",
          options: ["px", "%", "auto"],
          default: { value: "auto", unit: "auto" },
        },
        {
          name: "overflow",
          type: "select",
          options: ["visible", "hidden", "scroll", "auto"],
          default: "visible",
        },
      ],
    },
    {
      category: "Fill",
      properties: [
        {
          name: "backgroundColor",
          label: "Background",
          type: "color",
          default: "transparent",
        },
        {
          name: "opacity",
          type: "number-with-slider",
          min: 0,
          max: 100,
          default: 100,
        },
      ],
    },
    {
      category: "Border",
      properties: [
        {
          name: "borderRadius",
          label: "Radius",
          type: "number",
          unit: "px",
          min: 0,
          max: 999,
          default: 0,
        },
        {
          name: "borderWidth",
          label: "Width",
          type: "number",
          unit: "px",
          min: 0,
          max: 20,
          default: 0,
        },
        {
          name: "borderColor",
          label: "Color",
          type: "color",
          default: "transparent",
        },
        {
          name: "borderStyle",
          label: "Style",
          type: "select",
          options: ["none", "solid", "dashed", "dotted"],
          default: "none",
        },
      ],
    },
    {
      category: "Effects",
      properties: [
        {
          name: "boxShadow",
          label: "Shadow",
          type: "text",
          default: "none",
        },
        {
          name: "cursor",
          type: "select",
          options: ["default", "pointer", "grab", "text", "not-allowed"],
          default: "default",
        },
      ],
    },
  ],

  text: [
    {
      category: "Typography",
      properties: [
        {
          name: "content",
          label: "Text",
          type: "textarea",
          default: "",
        },
        {
          name: "fontFamily",
          label: "Font",
          type: "font-picker",
          default: "Inter",
        },
        {
          name: "fontSize",
          label: "Size",
          type: "number",
          unit: "px",
          min: 8,
          max: 200,
          default: 16,
        },
        {
          name: "fontWeight",
          label: "Weight",
          type: "select",
          options: ["300", "400", "500", "600", "700", "800", "900"],
          default: "400",
        },
        {
          name: "lineHeight",
          label: "Line Height",
          type: "number",
          min: 0.5,
          max: 4,
          default: 1.5,
        },
        {
          name: "letterSpacing",
          label: "Spacing",
          type: "number",
          unit: "px",
          min: -5,
          max: 20,
          default: 0,
        },
        {
          name: "color",
          type: "color",
          default: "#000000",
        },
        {
          name: "textAlign",
          label: "Align",
          type: "align-picker",
          options: ["left", "center", "right", "justify"],
          default: "left",
        },
      ],
    },
    {
      category: "Spacing",
      properties: [
        {
          name: "padding",
          type: "spacing",
          default: { top: 0, right: 0, bottom: 0, left: 0 },
        },
        {
          name: "margin",
          type: "spacing",
          default: { top: 0, right: 0, bottom: 0, left: 0 },
        },
      ],
    },
    {
      category: "Fill",
      properties: [
        {
          name: "backgroundColor",
          label: "Background",
          type: "color",
          default: "transparent",
        },
      ],
    },
  ],

  image: [
    {
      category: "Image",
      properties: [
        {
          name: "src",
          label: "Source",
          type: "image-upload",
          default: "",
        },
        {
          name: "alt",
          label: "Alt Text",
          type: "text",
          default: "",
        },
        {
          name: "objectFit",
          label: "Fit",
          type: "select",
          options: ["cover", "contain", "fill", "none"],
          default: "cover",
        },
      ],
    },
    {
      category: "Size",
      properties: [
        {
          name: "width",
          type: "dimension",
          options: ["px", "%", "auto"],
          default: { value: 100, unit: "%" },
        },
        {
          name: "height",
          type: "dimension",
          options: ["px", "vh", "auto"],
          default: { value: "auto", unit: "auto" },
        },
      ],
    },
    {
      category: "Border",
      properties: [
        {
          name: "borderRadius",
          label: "Radius",
          type: "number",
          unit: "px",
          min: 0,
          max: 999,
          default: 0,
        },
      ],
    },
  ],

  component: [
    {
      category: "Layout",
      properties: [
        {
          name: "padding",
          type: "spacing",
          default: { top: 0, right: 0, bottom: 0, left: 0 },
        },
        {
          name: "margin",
          type: "spacing",
          default: { top: 0, right: 0, bottom: 0, left: 0 },
        },
      ],
    },
    {
      category: "Size",
      properties: [
        {
          name: "width",
          type: "dimension",
          options: ["px", "%", "auto"],
          default: { value: 100, unit: "%" },
        },
        {
          name: "height",
          type: "dimension",
          options: ["px", "auto"],
          default: { value: "auto", unit: "auto" },
        },
      ],
    },
    {
      category: "Fill",
      properties: [
        {
          name: "backgroundColor",
          label: "Background",
          type: "color",
          default: "transparent",
        },
        {
          name: "opacity",
          type: "number-with-slider",
          min: 0,
          max: 100,
          default: 100,
        },
      ],
    },
  ],

  input: [
    {
      category: "Input",
      properties: [
        {
          name: "placeholder",
          type: "text",
          default: "Enter text...",
        },
        {
          name: "type",
          type: "select",
          options: ["text", "email", "password", "number", "tel", "url"],
          default: "text",
        },
      ],
    },
    {
      category: "Size",
      properties: [
        {
          name: "width",
          type: "dimension",
          options: ["px", "%", "auto"],
          default: { value: 100, unit: "%" },
        },
        {
          name: "height",
          type: "dimension",
          options: ["px", "auto"],
          default: { value: "auto", unit: "auto" },
        },
      ],
    },
    {
      category: "Typography",
      properties: [
        {
          name: "fontSize",
          label: "Size",
          type: "number",
          unit: "px",
          min: 8,
          max: 200,
          default: 14,
        },
        {
          name: "color",
          type: "color",
          default: "#000000",
        },
      ],
    },
  ],

  link: [
    {
      category: "Link",
      properties: [
        {
          name: "href",
          label: "URL",
          type: "text",
          default: "#",
        },
        {
          name: "target",
          type: "select",
          options: ["_self", "_blank"],
          default: "_self",
        },
      ],
    },
    {
      category: "Typography",
      properties: [
        {
          name: "content",
          label: "Text",
          type: "text",
          default: "Link",
        },
        {
          name: "fontSize",
          label: "Size",
          type: "number",
          unit: "px",
          min: 8,
          max: 200,
          default: 16,
        },
        {
          name: "color",
          type: "color",
          default: "#3b82f6",
        },
        {
          name: "textDecoration",
          label: "Decoration",
          type: "select",
          options: ["none", "underline"],
          default: "none",
        },
      ],
    },
    {
      category: "Spacing",
      properties: [
        {
          name: "padding",
          type: "spacing",
          default: { top: 0, right: 0, bottom: 0, left: 0 },
        },
      ],
    },
  ],
}
