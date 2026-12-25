# Efficient Paper Download

[Simplified Chinese](README.zh-CN.md) · [Download ZIP](https://github.com/NeuraLiying/efficient-paper-download/archive/refs/heads/main.zip) · [Try an example](https://arxiv.org/abs/2612.26994v2)

A Chrome extension that saves arXiv PDFs by **first affiliation, research keywords, and last author**. One click sends the paper to your chosen folder. No API key or account required.

![An arXiv PDF named 2612.26994v2.pdf becomes nus-scaling-diffusion-rl-yang-you.pdf in the Papers folder. Regular Chrome downloads keep their default location.](docs/workflow.svg)

Remember a diffusion RL paper from NUS with Yang You as the last author? Search your file manager for `nus`, `diffusion-rl`, or `yang-you`. Each is part of the filename.

## Install

1. [Download the repository](https://github.com/NeuraLiying/efficient-paper-download/archive/refs/heads/main.zip), unzip it and keep it in a permanent location.
2. Open `chrome://extensions` in desktop Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the **[ArxivNames](ArxivNames/)** folder inside the repository. It contains `manifest.json`. No build step is needed.
4. Open Chrome’s extensions menu and pin the extension with this green icon <img src="ArxivNames/icons/32.png" alt="Green document icon" width="20" height="20">. Its name starts with **arXiv**.

Open an arXiv [abstract](https://arxiv.org/abs/2612.26994v2), [HTML article](https://arxiv.org/html/2612.26994v2) or [PDF](https://arxiv.org/pdf/2612.26994v2) and click the green toolbar icon. By default the file goes to Chrome’s download folder.

## Keep papers together

Right-click the green icon and open **Options**. The settings page is currently in Simplified Chinese. Turn on the **switch at the top right** to choose a dedicated papers folder, then grant read/write access. You can choose a folder outside Downloads.

| How you save | Where the file goes |
| --- | --- |
| Extension icon, dedicated folder on | Your chosen folder. A ✓ on the icon confirms the save. |
| Extension icon, dedicated folder off | Chrome’s default location. The extension remembers your previous choice. |
| Chrome’s own download button | Chrome controls the location. Eligible arXiv PDF downloads also get a filename suggestion. |

Existing files stay in place. Duplicates get a number, such as ` (1)`. If you see **!**, check the folder permission and network connection, then try again. The toolbar fetches the original arXiv PDF. To preserve annotations, use the PDF viewer’s own save function.

## Choose a filename

The three naming styles appear in this order on the options page. The preview at the bottom updates as you choose a style.

| Option | How it works |
| --- | --- |
| **1. Affiliation, keywords, last author** (default) | Tries to identify the first listed institution, extracts a short topic from the title and abstract, and uses the final author in arXiv’s author list. |
| **2. Short title** | Uses a short title or a project name with a keyword. |
| **3. Full title** | Keeps title words in order, shortening very long filenames. |

Select the **checkbox below the three styles** to append the arXiv ID. If the link includes a version, the filename keeps it, as in `nus-scaling-diffusion-rl-yang-you-2612.26994v2.pdf`.

The naming rules work best with English-language machine learning papers. Unusual layouts, unfamiliar institutions and group authors can produce missing or incorrect fields. The last author is determined by order alone. If title lookup fails, the extension falls back to the ID or browser-provided name.

## Privacy and permissions

- **arXiv access** fetches metadata, article headers and PDFs from arXiv. Filename extraction runs locally, with no external AI service, analytics or PDF uploads.
- **downloads** lets Chrome send download events to the extension. It suggests names only for matching arXiv PDFs.
- **storage** saves naming preferences locally. IndexedDB keeps the folder handle and switch state. The rightmost button in the folder row clears the saved folder choice and leaves your files untouched.
- **offscreen** lets the extension read the first page with bundled PDF.js when saving directly to a folder. For PDFs over 64 MB, unavailable bylines or regular Chrome downloads, it tries the arXiv HTML header.

## Development

Edit the files in `ArxivNames/`, then click **Reload** on `chrome://extensions`. Run the offline tests with Node.js 22 or newer from the repository root.

```sh
node --test tests/*.test.mjs
```

For a naming issue, please include a public arXiv link, the generated name and the name you expected. You can omit your local folder path.

The extension bundles [Mozilla PDF.js](https://github.com/mozilla/pdf.js) 6.5.438, distributed under [Apache 2.0](ArxivNames/vendor/PDFjs-LICENSE.txt).
