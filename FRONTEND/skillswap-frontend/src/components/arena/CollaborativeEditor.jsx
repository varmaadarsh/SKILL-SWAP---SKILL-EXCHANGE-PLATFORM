import { useRef } from "react"
import Editor from "@monaco-editor/react"
import { MonacoBinding } from "y-monaco"

// Same Monaco engine as components/CodeEditor.jsx, but bound to a shared
// Y.Text instead of local React state - every keystroke goes through the
// CRDT, so simultaneous edits from multiple people merge correctly instead
// of "last save wins". MonacoBinding (from y-monaco) also renders everyone
// else's live cursor/selection using the awareness instance passed in.
const CollaborativeEditor = ({ ydoc, awareness, language = "javascript" }) => {
  const bindingRef = useRef(null)

  const handleMount = (editor) => {
    const yText = ydoc.getText("code")
    bindingRef.current = new MonacoBinding(yText, editor.getModel(), new Set([editor]), awareness)
  }

  return (
    <div className="rounded-xl overflow-hidden border border-paper-dim h-full">
      <Editor
        height="100%"
        language={language}
        theme="vs-dark"
        onMount={handleMount}
        options={{
          fontSize: 14,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: "on",
        }}
      />
    </div>
  )
}

export default CollaborativeEditor
