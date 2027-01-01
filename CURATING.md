# Curating The LLM Museum

[Visit the museum](https://junfeng142857.github.io/llm-museum/) · [Edit the catalog](https://github.com/Junfeng142857/llm-museum/edit/main/_data/museum.yml)

Open [`_data/museum.yml`](_data/museum.yml) in GitHub and click the pencil. Copy an existing exhibit or hall, keep the indentation, and change its fields. Commit to `main` or merge a review branch. GitHub Pages will rebuild the museum. The [Actions page](https://github.com/Junfeng142857/llm-museum/actions) shows the build status.

The YAML order controls the tour. Hall numbers, exhibit counts, menus, search results and the timeline come from the same file. Keep IDs stable so links and saved exhibits continue working when you move something. IDs must be unique across the catalog and start with a lowercase letter. Use lowercase letters, digits and hyphens.

## Add a label

Paste the following block under the chosen hall’s `exhibits:` line, aligned with its other entries. Give it a new ID. This example adds an interactive question and answer without changing JavaScript.

```yaml
      - id: vocabulary-sharing
        name: Tied Word Embeddings
        year: 2016
        idea: A model can use the same weights to read each token and to score it as a possible next token.
        change: Sharing can free up a substantial fraction of a small model’s parameter budget. Some large models keep independent input and output weights.
        question: How many weights does tying save with a vocabulary of 10,000 and a hidden width of 512?
        answer: The second matrix would have 10,000 × 512 entries. Tying saves 5,120,000 weights.
        papers:
          - [Using the Output Embedding to Improve Language Models, 'https://arxiv.org/abs/1608.05859']
```

Use a numeric `year` for a paper or milestone. For predictions, set `forecast: true` on the whole hall and omit the year. Quote strings containing a colon followed by a space, a leading hash or a YAML keyword. Each optional `papers` item is a pair of title and HTTPS URL. Quote titles that contain commas. Write plain text in the catalog.

## Add a gallery

Copy a hall under `halls:`. Set its ID, name, intro, image filename, alt text and a dark six-digit color in quotes. Place the image in [`assets/halls/`](assets/halls/) or use an existing one. Center the subject and leave space around it for cropping. Include at least one exhibit. The same art is used on the home page, in the gallery and in the index.

```yaml
  - id: reuse
    name: The Art of Reuse
    image: transformer.webp
    alt: Six glass plates suspended on golden filaments
    color: '#123a32'
    intro: Where can a model share work?
    exhibits:
      # Insert the label above at this indentation.
```

## Give visitors a comparison

For a two-way or three-way diagram, add `demo: flow` and a list of views to the exhibit. Each option has its own steps and caption. Keep the steps short for mobile readers.

```yaml
        demo: flow
        views:
          - label: Separate
            steps: [Input weights, Decoder, Output weights]
            note: Two independent matrices connect tokens with their features.
          - label: Tied
            steps: [Shared weights, Decoder, Shared weights]
            note: Read and score tokens using one matrix.
```

Specialized controls like `waves`, `heads`, `alibi` and `reverse` are implemented in [`assets/experiments.js`](assets/experiments.js). Reuse a demo only if its math and captions still fit. Set `start` to 0, 1 or 2 to start the head-sharing demo in MHA, MQA or GQA mode. The reversal demo reads `sentence` from YAML and displays the historical test metrics. A new type of simulation needs a new switch case. Ordinary exhibits can use the question and answer or diagram fields alone.

## Publishing and testing

For this repository, GitHub Pages should use **Deploy from a branch**, **main**, **/(root)**. Keep Jekyll enabled. It serializes the YAML once during the build. The browser never fetches the YAML separately. The page uses local fonts and images, with no CDN or API keys. Hash links such as [the ALiBi exhibit](https://junfeng142857.github.io/llm-museum/#exhibit/alibi) work on a project site.

For an optional local preview with Python 3.10 or newer, run these commands at the project root.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 tools/preview.py --check
python3 tools/preview.py --standalone
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local preview](http://127.0.0.1:8000/llm-museum/) or double-click `dist/LLM-Museum.html` for an offline copy. The preview helper fills the same data slot as Jekyll. Generated files stay out of Git. If the preview fails, check the reported YAML field and indentation. GitHub’s published version uses the actual Jekyll build.

For the optional browser tests, stop the server with Ctrl+C and run the following commands in the same virtual environment.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tools/test_site.py
```

The tests walk the full tour, interact with every exhibit, check for overflow, and exercise search, bookmarks and navigation. Use the `CHROMIUM` environment variable to point to an existing Chromium executable. Use a new browser profile for testing. The test uses that browser’s saved exhibits.

## Credits

The six gallery illustrations were generated for this museum. The diagrams are drawn in the browser. The research links on each label identify the original or related papers. Cormorant Garamond and DM Sans are locally hosted subsets, distributed with the SIL Open Font License texts in [`assets/fonts/`](assets/fonts/).
