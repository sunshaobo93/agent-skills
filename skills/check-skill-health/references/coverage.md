# Static coverage

The checker reads the entry, optional UI metadata and JSON files under scripts. It lists other entries without reading source code or executing it. It does not run network checks or inspect installed secrets. It checks common single-line inline Markdown links in the entry against names already seen inside the folder. Relative parent paths, absolute paths and unsupported targets are never opened. Remote links and anchors are unverified.

Only common scalar YAML fields, simple quoted values and basic literal or folded description blocks are recognized. This is a field check. Validate full YAML separately using a trusted parser. Nested metadata, escapes, tags, aliases, Markdown reference definitions, nested parentheses and mixed code spans may need manual review.

The tool avoids user-controlled output and reports sorted directory numbers instead of names. For a precise location, check a single directory. In batch mode, use a parent containing only the intended child directories. Hidden or non-directory entries at that level increment the skipped count.

Bounds per target include 3,000 entries, 10 nested directory levels, 1 MiB per text file, 12 MiB read in total, 500 links and 150 issue records plus a final limit flag. The batch parent may have at most 100 entries. Symbolic links, Windows junctions, multiply linked regular files and special files are refused. Selected data and cache directories are skipped and reported.

A static file scan is not a sandbox. Mounts, concurrent local changes, operating-system redirection or a compromised runtime are outside this model. Only use trusted local storage and a trusted runtime. Inspect executable sources, dependencies, hooks, permissions and provenance separately before use.
