# Polaris Planner

Show today's tasks together with the one-year goal they lead to.

[日本語の説明はこちら（くわしい使い方）](README.ja.md)

> [!IMPORTANT]
> **The interface is in Japanese only.** Buttons, messages, settings, and the note headings the plugin looks for are all Japanese. There is no English version yet.

## What it does

You write one goal sheet per period: year, quarter, month, week. The plugin links the sheets together. Press **つながる先：** (leads to) under one of today's tasks to see the week, month, quarter, and year goals it leads to.

- **Home**: this year's goals, the sheets for the current quarter, month, and week, today's tasks, the seven days of this week, projects, and recent notes. This week's goals are open, and the month and quarter are folded into one line each. Press a line to open it
- **Your note format stays**: if you already write daily or period notes, they keep their shape unless you choose otherwise. Goals are shown in a frame under the note title, on screen only
- **Notes are created when you open them**: links and buttons create one note at a time. An option creates the notes for the current period in advance
- **Goals carry down**: a short-term goal written in a yearly sheet can be copied into the quarterly sheet, and so on, with the **写す** (copy) button or automatically if you turn that on
- **Tasks stay in sync**: finishing a task on the home view, in the daily note, or in its task note updates the others
- **When plans change**: compare a few recovery plans at the end of the month, or see how many hours you are short when urgent work arrives

You add a view by writing a code block. An empty block shows the home view.

````
```polaris-planner
```
````

The other views are `今日` (today; shows this week's targets first, with tabs for the month, quarter, and year), `シート` (sheet), `プロジェクト` (project), `実践設定` (daily practice; only for daily notes that have the practice sheet headings), `見直し` (monthly review), and `組み直し` (replan). [README.ja.md](README.ja.md) explains each one.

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

## What changes when you install

If you already write notes, their format does not change unless you choose a new one. The first time you open the home view, three questions appear. If you accept them without changing anything, you keep your own format.

| Who | Notes after installing |
|---|---|
| You write with your own template | Your template stays. Once you have goals, a goal frame appears above your daily note |
| You write on blank notes, with no template | They stay blank |
| You are new to daily notes | They start in the Polaris Planner format, without the practice sheet fields |

| What stays | What changes |
|---|---|
| Your existing notes | A home note (`ホーム.md`) is created |
| Daily and period note templates | Once you have goals, goals or links to the periods above and below are drawn under the title of daily and period notes, on screen only |
| Settings and templates of other plugins such as Periodic Notes | Clicking a link to a period note that does not exist creates that one note in the format and place you chose |
| Headings and their order, for periods set to keep your own format | A line changes when you press **写す**, **完了**, or check a box |

If you use Periodic Notes, do not leave its daily note template empty. A note created from a Periodic Notes button with an empty template is blank.

## Install

This plugin is listed in the [Obsidian community directory](https://community.obsidian.md/plugins/polaris-planner). If you cannot find it in the Obsidian app, install it by hand:

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [release](https://github.com/kuma8088/obsidian-polaris-planner/releases).
2. **Before you add them to Obsidian**, check the code as described above.
3. Create the folder `.obsidian/plugins/polaris-planner/` in your vault and put the three files in it. `.obsidian` is a hidden folder.
4. Template files are optional, because the plugin carries its templates inside. If you switch a period that uses your own template to the Polaris Planner format, the **型のファイルを作る** (create the template file) button in the settings creates the file. If you want to edit the templates yourself, you can also copy the files in [templates](templates) (get them with **Code → Download ZIP** on this page) to a folder named `08_テンプレート` in your vault.
5. If you are new to daily notes, turn on **Daily notes** under **Settings → Core plugins** and set it as follows. If you already use other values, keep them: as long as this plugin's folder and format are left at their defaults, it reads today's note from the place set in Obsidian. Plans you already write there appear in the home view as they are. The plugin looks for them under the heading in this plugin's settings, then the heading in the [Day Planner](https://github.com/ivan-lednev/obsidian-day-planner) settings, then `今日の予定`; if none is found, the home view lets you pick a heading. You do not need to add headings or paste anything into your template. Turn on the extra features you want, described under [Formats and features](#formats-and-features).
   - New file location: `01_計画`
   - Date format: `YYYY/[04_日]/YYYY-MM-DD`
   - Template file location: `08_テンプレート/デイリーノート`
6. Restart Obsidian and turn on **Polaris Planner** under **Settings → Community plugins**.
7. Click the house icon in the left ribbon (**ホームを開く**). It creates `ホーム.md` with the empty code block shown above if the note does not exist, and opens it. The first time, the three questions about note formats and features appear.
8. Press the button (**2027年の目標を作る**) to create the yearly note. This creates one note. In December there are two buttons, for this year and next year. You can create only next year's.

Back up your vault before you try this in a vault you already use.

**To update**, first copy your vault folder as a backup. Then replace only the three files and restart Obsidian. Keep `data.json`, which holds your settings. Your notes do not change.

**If you update from 0.2.0 to 0.2.1**, only the look of the home view and of the goals at the top of your daily note changes. Your notes and settings stay as they are.

**If you update from 0.1.2 or earlier to 0.2.0 or later:**

- The questions do not appear on their own. The home view shows **ノートの形と使う機能を選べるようになりました。デイリーノートの上に、今の目標の枠を出すこともできます。今の使い方のまま動いています** (you can now choose formats and features; nothing has changed) once. Press **選ぶ** to open the questions
- Your settings for creating lower-period notes and copying goals down carry over. The project list and recent notes stay on. The practice sheet is on if your daily template or a note from the last seven days has its headings
- The goal frame starts off. Turn **目標の枠** on if you want it
- If you write blank daily notes without a template and your latest daily note has none of the plugin's fields, you are set to your own format. Daily notes are not created in advance, and the note made by **今日のノート** is blank
- Notes kept in Periodic Notes folders are not created in advance. They are created when you press their link or button
- If an earlier version already changed your notes, you are set to the Polaris Planner format; see [Going back to your own format](#going-back-to-your-own-format)

**Before going back to 0.1.2**, turn off **ノートを先に作る** and **目標を下の期間へ写す**. 0.1.2 does not know about per-period formats, so with them on it starts creating and writing notes again.

If you update from 0.1.0 to 0.1.1, also change one TaskNotes setting. If the home view shows a red message at the top, open the TaskNotes settings, go to **外観と操作** (Appearance), and turn off **チェックボックスの横に変換ボタンを表示** (the convert button next to checkboxes). While it is on with the TaskNotes defaults, pressing the small icon next to a task or goal replaces that line with a link and creates a note outside the task folder.

**To stop using it**, turn the plugin off. Your notes stay readable as plain Markdown. Code blocks marked `polaris-planner` remain, and you can delete them without affecting what you wrote.

Report problems in [Issues](https://github.com/kuma8088/obsidian-polaris-planner/issues). They are public, so do not include the contents of your notes or personal information.

## Formats and features

The first time you open the home view, the plugin asks three questions, in this order: the shape of daily notes (your headings on the left, the plugin's on the right), the shape of weekly, monthly, quarterly, and yearly notes, and which features to use. **始める** on the last screen saves your answers. Closing the window keeps the starting values and discards what you picked. Answering the questions creates no notes. You can change everything later under **Settings → Polaris Planner**: **これから作るノートの形** (format of notes you create from now on), **使う機能** (features), and **案内をもう一度見る** (show the questions again). Changes apply to notes created after that.

| Format | Result |
|---|---|
| **今の自分の形のまま** (keep your own) | Created with your template (Periodic Notes, else the core daily note), or blank. No headings or links are added |
| **Polaris Planner の形** | Created with the plugin's template. If Obsidian is set to your own template for that period, it is used until you change that setting to the path shown on screen |
| **使わない** (off; settings only for daily notes) | No notes are created for that period, and it is not shown in the frame or home view |

For a new user, a period starts in the Polaris Planner format if its template or latest note carries the plugin's marks, or if it has neither notes nor a template. Otherwise it keeps your own.

| Feature | New users start with | When on |
|---|---|---|
| **目標の枠** (goal frame) | On | Shows goals under the title of daily notes and plan notes, or links between periods. Nothing is written to the file |
| **実践設定シート** (practice sheet) | Off | Adds a button that creates the practice fields in a separate note. All five fields, including `固定式ビジュアルリマインダー`, then appear in the home view. If your daily template has the fields, you write them in the daily note |
| **ノートを先に作る** (create notes in advance) | Off | Creates the lower-period notes as soon as you write goals. When off, a note is created when you open its link |
| **目標を下の期間へ写す** (copy goals down) | Off | Fills empty goal sections from the period above. When off, use **写す** |
| **プロジェクトの一覧** (project list) | Off | Lists active projects on the home view |
| **最近のメモ** (recent notes) | Off | Shows the four newest memos on the home view |

When you turn the practice sheet off: without a template file, the fields are no longer added from the next daily note. If you used the template of an earlier version, today's goals also disappear from the note, so turn **目標の枠** on to keep seeing them. While the frame is also off, the settings and the third question screen show **次のデイリーノートから、今日の目標の表示もなくなります。続けて見るには「目標の枠」をオンにしてください** (today's goals will disappear from the next daily note; turn on the goal frame to keep seeing them). If your template file still has the fields, delete them from the template.

If a note in your own format has no `ターゲット` heading, the home view asks which heading you write goals under. Press **出さない** (do not show) if you do not want to be asked. Change the answer later with **選び直す** in the settings.

Weeks are counted from Monday. With the Sunday-based format `gggg-[W]ww`, Sunday is shown as part of the previous week.

## Going back to your own format

If an earlier version changed the shape of your notes:

1. Copy your whole vault folder as a backup
2. Under **Settings → Polaris Planner → これから作るノートの形**, set the periods to **今の自分の形のまま**. If you wrote on blank notes without a template, you are done
3. If you swapped templates, select your previous template again in Periodic Notes or the core daily notes settings
4. If the old template file is gone, copy a daily note from before you installed the plugin, delete what you wrote, save it as a template, and select it as in step 3
5. If you pasted headings into your own template, remove the block you added, from `実践設定シート` to `今日の予定`
6. Open tomorrow's note and check the shape. If a note for a later date already exists and you have not written in it, delete it and open it again

The plugin does not change notes you already wrote, or the settings and templates of other plugins.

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
- **Notes it creates**: a period or daily note when you press its button or click its link, in the folder and name format of that period's settings. With **ノートを先に作る** on, the lower-period notes of periods in the Polaris Planner format are created when a yearly sheet exists. The buttons for today's note and for a new project create one note even without a yearly sheet. It never overwrites a note that already exists
- **Notes it changes**:
  - Sheets for periods that are not over, in the Polaris Planner format: with the two options above on, fills empty goal sections and adds links to empty reverse-planning sections (blank lines, `-`, and `- [ ]` count as empty; lines such as `- [?]` or only a date are kept). Notes in your own format are not changed automatically
  - Any sheet: adds missing goals when you press **写す**
  - Daily notes: check marks, and draft questions when you press the button
  - Task notes: properties such as `状態` and `完了日`, when you press **完了** or check the task in a daily note. Recurring tasks are completed in TaskNotes: press **開く**, then the circle next to the name at the top of the note
  - Monthly review and replan notes: one property that records your choice
- **Settings**: `data.json` in the plugin folder. If the file is damaged and cannot be read, the plugin starts with default settings and keeps the original as `data-読めなかった設定-<date and time>.json` before saving new ones. To restore it, fix its contents, put them back in `data.json`, and restart Obsidian
- **Kept on this device only** (Obsidian's local storage): the last known state of synced check marks, and the names of notes you deleted so that they are not created again

Things worth knowing:

- While the plugin is on, it wraps Obsidian's function for opening links. When you click a link to a period note that does not exist yet, inside a sheet, the note is created in the format you chose instead of being empty. The same applies to links to sheets in daily notes. In the Polaris Planner format, if that year has no yearly sheet, Obsidian opens the link as usual. Only in a daily note with a `今日` code block, and with **ノートを先に作る** on, a message appears and no note is created. Turning the plugin off removes the wrapper
- The setting **週番号をISOにそろえる** (off by default) makes weeks start on Monday in the whole app
- A note in the task folder counts as a task only if its `状態` property has a value. The plugin does not write to other notes there, or to unfinished tasks archived in TaskNotes
- Notes you delete are not created again, as long as they are among the last 300 deleted and you do not re-create the sheet above them

It also uses parts of Periodic Notes, Calendar, TaskNotes, and Obsidian that are not part of the public plugin API. An update to those apps can break these parts.

## Tested on

- Obsidian 1.16.2 on macOS 27 (Apple silicon) and on Windows 11 (ARM, running in Parallels Desktop on a Mac). For the changes in 0.1.2, the list of plans and marking a plan as done were tested on macOS and Windows, the position of the 今日の実践設定シート section on Windows, and the rest on the Linux app in Docker. The following changes in 0.2.0 were tested on macOS 27.2 (Apple silicon): the setup questions, that updating from 0.1.2 does not change any notes by itself, the four ways to create today's note, typing and Japanese input conversion while the goal frame is shown, and turning four of the features on and off (including the goal frame). The rest was tested on the Linux app in Docker, and so were the changes in 0.2.1. On macOS 27.3.1 (Apple silicon), the changed parts also looked the same. Versions from 0.2.0 on have not been tested on Windows yet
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
