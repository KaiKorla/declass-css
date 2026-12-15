# Repository-specific token audit, not a general CSS parser or bundler.
# Playwright checks the entry/layer contract; Lightning CSS owns general syntax.
# Public declarations use --declass-NAME: VALUE; with no semicolons inside strings.
function compact(value,    i,c,out,quote,escaped,gap,previous) {
    out = ""; quote = ""; escaped = 0; gap = 0
    for (i = 1; i <= length(value); i++) {
        c = substr(value, i, 1)
        if (quote != "") {
            out = out c
            if (escaped) escaped = 0
            else if (c == "\\") escaped = 1
            else if (c == quote) quote = ""
        } else if (c ~ /[[:space:]]/) gap = 1
        else {
            # Keep token-separating whitespace and calc operator spacing. Only
            # argument-boundary whitespace may disappear for these fixed values.
            previous = substr(out, length(out), 1)
            if (gap && out != "" && c != ")" && c != "," && previous != "(" && previous != ",") out = out " "
            gap = 0
            if (c == "\"" || c == "\047") quote = c
            out = out c
        }
    }
    return out
}

# Strip comments while respecting quoted strings; carry lexical state over lines.
function uncomment(line,    i,c,nextc,out) {
    out = ""
    for (i = 1; i <= length(line); i++) {
        c = substr(line, i, 1); nextc = substr(line, i + 1, 1)
        if (in_comment) {
            if (c == "*" && nextc == "/") { in_comment = 0; i++; out = out " " }
        } else if (string_quote != "") {
            out = out c
            if (string_escape) string_escape = 0
            else if (c == "\\") string_escape = 1
            else if (c == string_quote) string_quote = ""
        } else if (c == "/" && nextc == "*") { in_comment = 1; i++ }
        else {
            out = out c
            if (c == "\"" || c == "\047") string_quote = c
        }
    }
    return out
}

function references(text, owner,    hit,name,tail) {
    while (match(text, /var[[:space:]]*\([[:space:]]*--(declass|sf)-[A-Za-z0-9_-]+/)) {
        hit = substr(text, RSTART, RLENGTH)
        sub(/^var[[:space:]]*\([[:space:]]*/, "", hit)
        referenced[hit] = 1
        if (owner != "") edges[owner SUBSEP hit] = 1
        text = substr(text, RSTART + RLENGTH)
    }
}

# Quoted content is not an executable declaration or var() reference. Preserve
# strings in token_source above so frozen font defaults still compare exactly.
function unquoted(text,    i,c,out,quote,escaped) {
    out = ""; quote = ""; escaped = 0
    for (i = 1; i <= length(text); i++) {
        c = substr(text, i, 1)
        if (quote != "") {
            if (escaped) escaped = 0
            else if (c == "\\") escaped = 1
            else if (c == quote) quote = ""
            out = out " "
        } else if (c == "\"" || c == "\047") { quote = c; out = out " " }
        else out = out c
    }
    return out
}

function visit(name,    edge,parts,child) {
    if (visiting[name] == 1) { cycle = 1; return }
    if (visiting[name] == 2) return
    visiting[name] = 1
    for (edge in edges) {
        split(edge, parts, SUBSEP)
        if (parts[1] == name) visit(parts[2])
    }
    visiting[name] = 2
}

BEGIN { FS = "\t" }
FILENAME == ARGV[1] {
    if ($0 ~ /^#/ || $0 ~ /^[[:space:]]*$/) next
    if (NF != 2 || $1 !~ /^--declass-[A-Za-z0-9_-]+$/ || $1 in expected) manifest_bad = 1
    expected[$1] = compact($2); expected_count++
    next
}
FNR == 1 {
    if (in_comment || string_quote != "") lexical_bad = 1
    in_comment = 0; string_quote = ""; string_escape = 0
}
{
    clean = uncomment($0)
    all_source = all_source clean "\n"
    if (FILENAME ~ /\/tokens\.css$/) token_source = token_source clean "\n"
}
END {
    if (in_comment || string_quote != "") lexical_bad = 1
    remaining = token_source
    while (match(remaining, /--declass-[A-Za-z0-9_-]+[[:space:]]*:/)) {
        declaration = substr(remaining, RSTART, RLENGTH)
        name = declaration; sub(/[[:space:]]*:$/, "", name)
        remaining = substr(remaining, RSTART + RLENGTH)
        end = index(remaining, ";")
        if (!end) { lexical_bad = 1; break }
        value = substr(remaining, 1, end - 1)
        remaining = substr(remaining, end + 1)
        count[name]++; definition_count++
        if (!(name in expected)) unexpected++
        else if (compact(value) != expected[name]) changed++
        references(value, name)
    }
    for (name in expected) if (!(name in count)) missing++
    for (name in count) if (count[name] > 1) duplicate++
    executable = unquoted(all_source)
    remaining = executable
    while (match(remaining, /--sf-[A-Za-z0-9_-]+[[:space:]]*:/)) {
        legacy_declarations++
        remaining = substr(remaining, RSTART + RLENGTH)
    }
    interface_ok = !manifest_bad && !lexical_bad && expected_count == 53 && definition_count == 53 && !missing && !unexpected && !duplicate && !changed && !legacy_declarations
    printf "static.public-token-interface\t%s\tdefinitions=%d expected=53 missing=%d unexpected=%d duplicate=%d changed-defaults=%d legacy-declarations=%d\n", interface_ok ? "PASS" : "FAIL", definition_count, missing, unexpected, duplicate, changed, legacy_declarations

    references(executable, "")
    for (name in referenced) {
        reference_count++
        if (!(name in count)) undefined++
    }
    for (name in count) visit(name)
    dependencies_ok = !lexical_bad && !undefined && !cycle
    printf "static.token-dependencies\t%s\treferenced=%d undefined=%d cycles=%d\n", dependencies_ok ? "PASS" : "FAIL", reference_count, undefined, cycle ? 1 : 0
    exit !(interface_ok && dependencies_ok)
}
