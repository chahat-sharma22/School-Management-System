"use client";
import React from "react";

import dynamic from "next/dynamic";

const CKEditor = dynamic(() => import("ckeditor4-react").then((mod) => mod.CKEditor), { ssr: false });

interface PresentationEditorProps {
  value: string;
  onChange: (data: string) => void;
  placeholder?: string;
  height?: number;
  disabled?: boolean;
}

const PresentationEditor: React.FC<PresentationEditorProps> = ({
  value,
  onChange,
  placeholder = `Type here...`,
  height = 150,
  disabled = false
}) => {
  const editorRef = React.useRef<any>(null);

  React.useEffect(() => {
    if (editorRef.current) {
      const currentData = editorRef.current.getData();
      if (value !== currentData) {
        editorRef.current.setData(value || "");
      }
    }
  }, [value]);

  return (
  <div className="w-full">
    <div className="rounded shadow-sm overflow-auto">
      <CKEditor
        initData= {value}
        config={{
          // Remove security notifications and warnings
          versionCheck: false,
          notification_aggregationTimeout: 0,
          // placeholder,
          editorplaceholder: placeholder,
          extraPlugins: "editorplaceholder",

          // Toolbar configuration
          toolbar: [
            { name: "document", items: ["Source", "-", "NewPage", "Preview", "Print"] },
            { name: "clipboard", items: ["Cut", "Copy", "Paste", "PasteText", "PasteFromWord", "-", "Undo", "Redo"] },
            { name: "editing", items: ["Find", "Replace", "-", "SelectAll"] },
            {
              name: "basicstyles",
              items: ["Bold", "Italic", "Underline", "Strike", "Subscript", "Superscript", "-", "RemoveFormat"]
            },
            {
              name: "paragraph",
              items: [
                "NumberedList",
                "BulletedList",
                "-",
                "Outdent",
                "Indent",
                "-",
                "Blockquote",
                "CreateDiv",
                "-",
                "JustifyLeft",
                "JustifyCenter",
                "JustifyRight",
                "JustifyBlock"
              ]
            },
            { name: "links", items: ["Link", "Unlink", "Anchor"] },
            "/",

            { name: "insert", items: ["Image", "Table", "HorizontalRule", "SpecialChar", "PageBreak"] },
            { name: "styles", items: ["Styles", "Format", "Font", "FontSize"] },
            { name: "colors", items: ["TextColor", "BGColor"] },
            { name: "tools", items: ["Maximize", "ShowBlocks"] }
          ],

          // Basic configuration
          height,
          width: "100%",
          resize_enabled: true,
          resize_dir: "vertical",
          resize_minHeight: Math.max(200, height),
          resize_maxHeight: 600,

          // Content settings
          allowedContent: true,

          // Auto-features
          autoGrow_onStartup: true,
          autoGrow_minHeight: Math.max(height, 200),
          autoGrow_maxHeight: 600,
          autoGrow_bottomSpace: 50,

          // Enhanced editing features
          enterMode: 1, // ENTER_P
          shiftEnterMode: 2, // ENTER_BR

          // Remove unwanted plugins
          removePlugins: "elementspath",

          // Custom CSS for rounded borders and styling
          contentsCss: [
            "https://cdn.ckeditor.com/4.22.1/standard-all/contents.css",
            "data:text/css," +
              encodeURIComponent(`
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
                font-size: 14px;
                line-height: 1.6;
                color: #374151;
                background-color: #ffffff;
                margin: 16px;
              }
              
              @media (max-width: 768px) {
                body {
                  font-size: 16px;
                  margin: 8px;
                }
                
                p, ul, ol, table {
                  font-size: 16px;
                }
                
                h1 { font-size: 1.5rem; }
                h2 { font-size: 1.25rem; }
                h3 { font-size: 1.125rem; }
              }
              
              .cke_editable {
                border-radius: 0.5rem;
                border: none !important;
                outline: none !important;
                box-shadow: none !important;
              }
              
              p {
                margin-bottom: 1em;
              }
              
              h1, h2, h3, h4, h5, h6 {
                margin-top: 1.5em;
                margin-bottom: 0.5em;
                font-weight: 600;
              }
              
              blockquote {
                border-left: 4px solid #e5e7eb;
                padding-left: 1rem;
                margin: 1rem 0;
                font-style: italic;
                color: #6b7280;
              }
              
              ul, ol {
                padding-left: 2rem;
                margin: 1rem 0;
              }
              
              table {
                border-collapse: collapse;
                width: 100%;
                margin: 1rem 0;
              }
              
              table td, table th {
                border: 1px solid #e5e7eb;
                padding: 8px 12px;
              }
              
              table th {
                background-color: #f9fafb;
                font-weight: 600;
              }
              
              a {
                color: #3b82f6;
                text-decoration: underline;
              }
              
              a:hover {
                color: #1d4ed8;
              }
            `)
          ],

          // Language and localization
          language: "en",
          defaultLanguage: "en",

          // Disable update notifications
          updateCheck: false,

          // Custom styles
          stylesSet: [
            { name: "Paragraph", element: "p" },
            { name: "Heading 1", element: "h1" },
            { name: "Heading 2", element: "h2" },
            { name: "Heading 3", element: "h3" },
            { name: "Preformatted Text", element: "pre" }
          ],

          // Format tags
          format_tags: "p;h1;h2;h3;h4;h5;h6;pre;div"
        }}
        onChange={(event: any) => {
          if (!disabled) {
            onChange(event.editor.getData());
          }
        }}
        onInstanceReady={(evt: any) => {
          // Additional setup when editor is ready
          editorRef.current = evt?.editor;

          // Disable editor if needed
          if (disabled && evt?.editor) {
            evt.editor.setReadOnly(true);
          }

          // Remove any notification bars and style the editor
          setTimeout(() => {
            try {
              const editorDoc = evt?.editor?.document;
              if (editorDoc) {
                const notifications = editorDoc.find(".cke_notification");
                if (notifications && notifications.count() > 0) {
                  for (let i = 0; i < notifications.count(); i++) {
                    notifications.getItem(i).remove();
                  }
                }
              }
              const editorElement = evt?.editor?.container;
              if (editorElement && editorElement.$) {
                const editorDOM = editorElement.$;
                editorDOM.style.border = "none";
                editorDOM.style.borderRadius = "0.5rem";
                editorDOM.style.overflow = "visible";
              }
              const toolbarElement = evt?.editor?.ui.space("top");
              if (toolbarElement && toolbarElement.$) {
                toolbarElement.$.style.borderRadius = "0.5rem 0.5rem 0 0";
                toolbarElement.$.style.backgroundColor = "#f9fafb";
                toolbarElement.$.style.borderBottom = "1px solid #e5e7eb";
                toolbarElement.$.style.border = "none";
              }

              // Style the content area
              const contentElement = evt?.editor?.ui.contentsElement;
              if (contentElement && contentElement.$) {
                contentElement.$.style.borderRadius = "0 0 0.5rem 0.5rem";
                contentElement.$.style.border = "none";
                contentElement.$.style.overflow = "visible";
              }
            } catch (error) {
              console.warn("Error styling CKEditor:", error);
            }
          }, 100);
        }}
        readOnly={disabled}
      />
    </div>
  </div>
  );
};

export default PresentationEditor;