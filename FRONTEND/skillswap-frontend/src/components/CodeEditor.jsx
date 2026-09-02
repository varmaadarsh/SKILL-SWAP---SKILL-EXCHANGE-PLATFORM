import Editor from "@monaco-editor/react"

// Thin wrapper around Monaco Editor (the same editor engine as VS Code) so
// the coding test and practice tasks share one consistent, in-browser code
// editor - no external IDE needed.
const CodeEditor = ({ value, onChange, height = "320px", language = "javascript" }) => {
  return (
    <div className="rounded-xl overflow-hidden border border-paper-dim">
      <Editor
        height={height}
        language={language}
        theme="vs-dark"
        value={value}
        onChange={(v) => onChange(v ?? "")}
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

export default CodeEditor
