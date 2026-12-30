# Polaris Planner

Show today's tasks together with the one-year goal they lead to.

[日本語の説明はこちら（くわしい使い方）](README.ja.md)

> [!IMPORTANT]
> **The interface is in Japanese only.** Buttons, messages, settings, and the note headings the plugin looks for are all Japanese. There is no English version yet.

## What it does

You write one goal sheet per period: year, quarter, month, week. The plugin links the sheets together and shows, next to each of today's tasks, the week, month, quarter, and year goals it leads to.

- **Home**: this year's goals, the sheets for the current quarter, month, and week, today's tasks, the seven days of this week, projects, and recent notes
- **Notes are created for you**: once you create the yearly note, the quarter, month, week, and day notes for the current period are created and linked
- **Goals carry down**: a short-term goal written in a yearly sheet can be copied into the quarterly sheet, and so on
- **Tasks stay in sync**: finishing a task on the home view, in the daily note, or in its task note updates the others
- **When plans change**: compare a few recovery plans at the end of the month, or see how many hours you are short when urgent work arrives

You add a view by writing a code block. An empty block shows the home view.

````
```polaris-planner
```
````

The other views are `今日` (today), `シート` (sheet), `プロジェクト` (project), `実践設定` (daily practice), `見直し` (monthly review), and `組み直し` (replan). [README.ja.md](README.ja.md) explains each one.

## Check the code with an AI before you install

`main.js` in a release is a byte-for-byte copy of [src/main.js](src/main.js). It is not bundled or minified, so you, or an AI assistant, can read all of it. Download the files, do not open them in Obsidian yet, and ask:

```
Read all of main.js without running it. Tell me whether it
1. talks to the internet,
2. reads or writes files outside the vault,
3. runs other programs or code it did not ship with.
Quote the lines you find and explain what they are for.
Then list which notes it creates or changes, and when.
Separate what you confirmed from what you could not confirm.
```

An AI can miss things. If the answer does not convince you, do not install the plugin.

## Install

This plugin is listed in the [Obsidian community directory](https://community.obsidian.md/plugins/polaris-planner). If you cannot find it in the Obsidian app, install it by hand:

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [release](https://github.com/kuma8088/obsidian-polaris-planner/releases).
2. **Before you add them to Obsidian**, check the code as described above.
3. Create the folder `.obsidian/plugins/polaris-planner/` in your vault and put the three files in it. `.obsidian` is a hidden folder.
4. Copy the files in [templates](templates) (get them with **Code → Download ZIP** on this page) to a folder named `08_テンプレート` in your vault.
5. Under **Settings → Core plugins**, turn on **Daily notes** and set it as follows. If you already use other values, keep them: as long as this plugin's folder and format are left at their defaults, it reads today's note from the place set in Obsidian. Plans you already write there appear in the home view as they are. The plugin looks for them under the heading in this plugin's settings, then the heading in the [Day Planner](https://github.com/ivan-lednev/obsidian-day-planner) settings, then `今日の予定`; if none is found, the home view lets you pick a heading. To also use the `デイリータスクの選択` list and the question sentences with your own template, open `デイリーノート`, one of the files you copied in step 4, copy everything from the `実践設定シート` heading through the end of the `今日の予定` section, and paste it into your template without changing the heading names.
   - New file location: `01_計画`
   - Date format: `YYYY/[04_日]/YYYY-MM-DD`
   - Template file location: `08_テンプレート/デイリーノート`
6. Restart Obsidian and turn on **Polaris Planner** under **Settings → Community plugins**.
7. Click the house icon in the left ribbon (**ホームを開く**). It creates `ホーム.md` with the empty code block shown above if the note does not exist, and opens it.
8. Press the button (**2027年の目標を作る**) to create the yearly note. In December there are two buttons, for this year and next year. You can create only next year's.

Back up your vault before you try this in a vault you already use.

**To update**, first copy your vault folder as a backup. Then replace only the three files and restart Obsidian. Keep `data.json`, which holds your settings. Your notes do not change.

If you update from 0.1.0 to 0.1.1, also change one TaskNotes setting. If the home view shows a red message at the top, open the TaskNotes settings, go to **外観と操作** (Appearance), and turn off **チェックボックスの横に変換ボタンを表示** (the convert button next to checkboxes). While it is on with the TaskNotes defaults, pressing the small icon next to a task or goal replaces that line with a link and creates a note outside the task folder.

**To stop using it**, turn the plugin off. Your notes stay readable as plain Markdown. Code blocks marked `polaris-planner` remain, and you can delete them without affecting what you wrote.

Report problems in [Issues](https://github.com/kuma8088/obsidian-polaris-planner/issues). They are public, so do not include the contents of your notes or personal information.

### Works with

| Plugin | Needed? | Used for |
|---|---|---|
| [TaskNotes](https://github.com/callumalpass/tasknotes) | Needed for task notes | Reads and completes task notes. Set its field names as described in [README.ja.md](README.ja.md) |
| [Periodic Notes](https://github.com/liamcain/obsidian-periodic-notes) | Optional | Folder and name format of the period notes |
| [Calendar](https://github.com/liamcain/obsidian-calendar-plugin) | Optional | Opens a weekly note from the week number |

The plugin never installs or updates other plugins.

## Network, files, and data

- **Network**: the plugin's code makes no network requests. No telemetry, no ads, no account, no payment
- **Files outside the vault**: the plugin's code does not read or write any
- **Notes it creates**: yearly to weekly sheets and daily notes inside the folders in the settings, only when a yearly sheet for this plugin exists. The buttons for today's note and for a new project create one note even without a yearly sheet. It never overwrites a note that already exists
- **Notes it changes**:
  - Sheets for periods that are not over: fills empty goal sections, adds links to empty reverse-planning sections (blank lines, `-`, and `- [ ]` count as empty; lines such as `- [?]` or only a date are kept), and adds missing goals when you press **写す**
  - Daily notes: check marks, and draft questions when you press the button
  - Task notes: properties such as `状態` and `完了日`, when you press **完了** or check the task in a daily note. Recurring tasks are completed in TaskNotes: press **開く**, then the circle next to the name at the top of the note
  - Monthly review and replan notes: one property that records your choice
- **Settings**: `data.json` in the plugin folder. If the file is damaged and cannot be read, the plugin starts with default settings and keeps the original as `data-読めなかった設定-<date and time>.json` before saving new ones. To restore it, fix its contents, put them back in `data.json`, and restart Obsidian
- **Kept on this device only** (Obsidian's local storage): the last known state of synced check marks, and the names of notes you deleted so that they are not created again

Things worth knowing:

- While the plugin is on, it wraps Obsidian's function for opening links. When you click a link to a period note that does not exist yet, inside a sheet, the note is created from your template instead of being empty. The same applies to links to sheets in this plugin's daily notes. If that year has no yearly sheet, a message appears and no note is created. Turning the plugin off removes the wrapper
- The setting **週番号をISOにそろえる** (off by default) makes weeks start on Monday in the whole app
- A note in the task folder counts as a task only if its `状態` property has a value. The plugin does not write to other notes there, or to unfinished tasks archived in TaskNotes
- Notes you delete are not created again, as long as they are among the last 300 deleted and you do not re-create the sheet above them

It also uses parts of Periodic Notes, Calendar, TaskNotes, and Obsidian that are not part of the public plugin API. An update to those apps can break these parts.

## Tested on

- Obsidian 1.16.2 on macOS 27 (Apple silicon) and on Windows 11 (ARM, running in Parallels Desktop on a Mac). For the changes in 0.1.2, the list of plans and marking a plan as done were tested on macOS and Windows, the position of the 今日の実践設定シート section on Windows, and the rest on the Linux app in Docker
- Not tested: x64 (Intel or AMD) Windows PCs, regular Linux PCs, iPhone, iPad, Android, and using two devices with sync. The plugin does not use desktop-only features, so it can be turned on there, but we have not confirmed that it works

## Develop

Node.js 22 or later. No packages to install.

```
npm run build
npm test
```

## Credits

The headings on the sheets follow "reward-sense planning" (報酬感覚プランニング) introduced in the book 『ヤバい集中力』 by Yu Suzuki (鈴木祐). This plugin is not affiliated with or endorsed by the author or the publisher, and the explanations were written for this plugin.

## License

[MIT](LICENSE)
