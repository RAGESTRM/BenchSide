# What changed

Newest first. Get the app from [benchsideapp.github.io](https://benchsideapp.github.io/).

## 2.14.0 (1 Jan 2027)

**Worth a second look after this update.** Your saved work is kept as it is. These older results came from sums or readings that are now right, so check them if you still rely on them:

- Plate maps labelled as a 1:N series, and old plate reader results: open or label them again.
- Growth curves over midnight or longer than 24 hours, with several blank columns, or with units typed in the boxes: import them again.
- qPCR efficiencies typed with decimal commas or a % sign: measure them again.
- Protocols made with "Split into steps": compare the times with the source. Run records with two timers of the same name may have their times swapped.
- Solved equations, and the ± of unknowns on an S-curve.
- Ladders placed automatically on a gel, and colony counts that were corrected by hand or came from crowded plates.
- Molar masses of ions, and of hydrates typed with a space. Weights of streptomycin sulfate, calcium pantothenate, oxalic acid, spermine and nucleotides: compare with the label.
- Cell counts whose dilution was typed as a power of ten with a minus. Saved recipes with agar or another Fixed row: that row keeps its amount when the volume changes.
- Imported stock lists: expiry dates and amounts. Your own ladders typed with kb or with thousands commas.
- Plates in an A-4-62 rotor now use 15.4 cm, not 18 cm.

- Molar mass reads ions and hydrates correctly: NH4+ is 18.04, SO42- is 96.06, and MgCl2 6H2O works with a space. It shows how it read a formula, asks when there are two ways, and refuses isotopes and abbreviations such as OAc. The assistant uses the same reader.
- Dilution: switching between 1:n and 10^-n keeps the dilution. 1:2 stays 1:2 and no longer turns into 1:10.
- Molarity: changing the unit of the answer converts it, and the next tab starts from that answer. 500 mL no longer turns into 500 µL.
- Medium / buffer: picking a second reagent renames the row, a new unit for the wanted concentration no longer changes the stock, and Complete DMEM is filled up with DMEM. You can now type what a recipe is filled up with. Recipes that would not open after a change to Solid or Stock open again.
- Counting tools: a tile only ever adds one. Taking one off has its own bar under the tiles in Cell counter, Blood cell counter and Counters, with arrows to pick another tile. The tiles no longer move when the total is reached.
- Undo in Blood cell counter and Counters takes back exactly the last thing you did, a minus or a typed count included.
- Cell counter: with Live / dead on and no dilution set, it says that the dye is not counted yet and offers the factor 2.
- Cell culture: adherent and suspension cells each keep their own density. A density per cm² no longer turns into one per mL.
- Plate maps: a 1:N series starts at the first dilution you set, tapping the next row no longer changes the one before, and in several wells a change goes only into the component you touched.
- Plate reader: strips and part plates keep every well. A cell such as "-", NaN or OVFLW leaves one gap that is counted and named, instead of ending the plate. A list with several plates or times gives one reading for each, and two wavelengths side by side are both read.
- Files and pasted cells: when "1,234" can be 1.234 or 1234, the app asks. The separator is found from the whole file, so a title line or a comma in a name no longer cuts the table apart, and a pasted column such as 0,123 stays one column.
- Growth curves: clock times that pass midnight, dates, seconds and Excel times over 24 hours are read correctly, and the app says what it did. When the clock goes back a little, it asks why.
- qPCR efficiency: decimal commas are read right, all Ct values of a line are used, and the box shows what it read and what it left out.
- Tables: a test result disappears when you change the data or the groups, so an old p value never stays beside new numbers.
- Protocols from pasted text: times such as 1/2 h, 1,5 h, 1:30 h and 1 h 30 min give the right timer, a wrapped line that begins with a number stays in its step, lists with letters or without numbers are split, and long steps keep their whole text. Times without a timer are named, and the text you pasted stays with the protocol.
- Imported protocols say "Not checked" until you tap "I have checked it", also while a run is open.
- Run records: two timers with the same name keep their own times.
- My equations: "Find" gives only true solutions, lists them when there are several, and says so when there is none. Very large and very small numbers work too. Units are labels, and the page now says that nothing is converted and points out units that do not go together.
- Calibration curve: the 95% range of an unknown on an S-curve no longer changes when you add other unknowns.
- Colony counter: your own marks survive a new count and nothing counts twice; a removed mark does not come back. A mark that stands for several colonies can be corrected. A crowded plate is called crowded instead of countable, and black writing no longer makes the app count the wrong kind of spots.
- Gel / Blot: the ladder is matched with the way large bands crowd together, and when more than one reading fits the app says so and lets you set two markers. Markers you set by hand stay, also when you turn the photo.
- Saved work: an item moved into a folder stays there after a restart, in every tool. When a screen has a problem it keeps your presets, own rotors, timers and folders, and a copy of what was stored. A phone without space says so and still saves timers and lists.
- Protocols: opening another protocol during a run, finishing while a timer runs, or lowering the number of samples now asks first. "Start run" is no longer half covered by the taskbar. Older protocols keep "per sample", places and links.
- Notes: Enter in the middle of a line, or pasting several lines, no longer shows text twice.
- Freezer map: moving a tube ends when you leave the box, a move can be undone, and Undo leaves the other places alone.
- Backup, sync and Bin: a backup file also holds presets, own rotors and each tool's trash, never your keys. Restoring says when something here is newer and can add the older version as a copy. When two devices change the same item, both versions are kept. Deleting for good asks first.
- Number pad, in every tool: deleting part of 1.5 ×10⁻⁷ can no longer leave 1.5. ± followed by a digit starts a new negative number. Only Done stores a number; a tap beside the pad, Esc or Back leaves everything as it was.
- Ticks in Master mix, Medium / buffer and Cell culture belong to the amount: when it changes, the row opens again and says what it was. A duplicate starts without ticks.
- Master mix: after changing the reaction volume the app offers to scale the volumes per reaction.
- Molarity, Dilution and Medium / buffer say when a substance is sold as a liquid or solution (hydrochloric acid, ammonia, formaldehyde and about 35 more) and how much to take from the usual bottle. Horse myoglobin is now 17,570 g/mol, with heme.
- Medium / buffer shows the final volume as you typed it, and an over-full recipe is copied with a warning.
- Dilution: the same concentration in two units no longer crashes the tool, and results for two substances are saved apart.
- Unit converter: every tab has its own rounding, and a result is shown in full when rounding would move it by more than 5 %. RPM and RCF: an old own radius no longer counts by itself, and Undo brings back a deleted rotor also after you left the tool.
- Calibration curve: a switch for amounts typed as log10 values (qPCR). Looking at a fitted value or the formula keeps the fit, and a curve that is not fitted says so at every unknown.
- Colony counter: spots are judged by their outline. One large colony counts as one and touching ones are told apart; writing and scratches are left out; a plate lit from one side no longer shows colonies along its edge. On 203 drawn plates the average error fell from 19 to 7 %.
- Cell counter and Blood cell counter: every finger counts, also when two overlap. Text that is not a number (1:20, 500 µL, 45+3) gives a sentence instead of a wrong result, and changing 1:n to 10⁻ⁿ keeps the dilution. The sample volume starts empty. Each blood counter has a switch "Not a white cell".
- Cell culture: a duplicate has no running timers; a split timer keeps the doubling time it was started with; passages start from your vial, can be renumbered once and the newest removed; splits such as 1:2.5 work; your own volumes stay with their vessel.
- Plate maps: pipetting marks and notes are kept, so you can go on where you stopped. Auto-label asks before it replaces labels and can be undone. Copying or deleting a plate no longer switches the open one.
- **Timers:** "Add 1 minute" on Home no longer changes the set time, and Edit then Save with nothing changed no longer stops a running timer.
- **Alarms** ring at the time they show after you travel to another time zone. A snoozed alarm keeps its minutes.
- **Protocols:** a run has its own copy of the tables. What you type during a run goes into that run's record, and the protocol stays as written. Values typed in earlier runs are still in the protocol: clear them once.
- **Calendar:** 22:00 to 1:00 ends on the next day, and the form says so. It used to become one hour.
- **Stock:** "Jun-27" is the end of June 2027, and a date that cannot be read stays empty with its text in the notes. "Warn me at" must be a number. 1,000 and 1,5 in one sheet are both read correctly. Check expiry dates and amounts from sheets imported earlier.
- **Scientific calculator:** Rnd rounds to the number format you chose. Messages appear at the top and no longer cover the keys 1, 2 and 3. Changing the data clears the old statistics, and a pasted list is taken whole. A derivative that does not exist (1/x at 0, |x| at 0) now says so.
- **Photo Measure:** the ± of a line counts how finely you could place its ends at the zoom you used, so it is larger and more honest on big phone photos. Lines measured before keep the old figure.
- **Restriction sites:** enzymes with free letters in their site (BglI, HinfI and others) are found when the sequence has an N there, and places that are not certain are listed as possible. After a paste you choose circular or linear first. New notes for dcm methylation (StuI, MscI, ApaI, EcoO109I, BstXI, SfiI, FseI, BsaI) after NEB's table.
- **Sequence:** "Open in Protein" stops at the first stop. A stop inside a protein is named and only the part before it is counted. The partner primer gets the same warnings as the first one.
- **Ladders, Gel / Blot:** sizes such as "3 kb" and "10,000" are read correctly, and what cannot be read is named. Look at ladders of your own that you typed with kb or thousands commas.
- **qPCR:** 27,113 is read as 27.113, a Ct above 60 is left out and named, and an efficiency such as 94% is read or refused instead of counting as 2.
- **Growth curves:** a box with text in it (0.05 OD) asks to be corrected instead of counting as 0. Columns Blank 1, Blank 2 are averaged and subtracted. 1,234 beside 0.5 is 1.234. Look again at curves with several blank columns or with units in the boxes.
- **Enzyme kinetics:** the unit in the column name, such as Substrate (mM), is used.
- **Plate reader:** a sample with wells above the reader's range says how many, its mean is marked with >, and a sample with only such wells stays in the list.
- **Tables and statistics:** no p value when the values inside each group are all the same. A curve that turns inside the standards names both amounts. Signals typed as 0,415 are read correctly. If the first row could be names or data, the app asks. New numbers show up under Stats at once.
- **Assistant:** round(4.383, 2) works. Letters that are not DNA are named and no Tm is given. An unknown table is an error, never another table.
- **Excel files:** 98 % comes in as 98 under "Viab (%)", and formulas without a saved result are named.
- **Dilution:** the suggested dilution per step works when you type it in. Texts follow the style you chose (1:n or 10⁻ⁿ). Cells and CFU can no longer be diluted into each other. Warnings start at 1 µL and 1 mg. Sharing sends the whole recipe, tube by tube. Steps you typed yourself stay when the switch goes off and on. Loading a saved result has Undo.
- **Number pad:** a computer keyboard works in every tool: digits, point, Backspace, e and Enter. Amounts are never shown with fewer than three figures (10.5 µL is no longer 11 µL).
- **Molarity:** presets can be named and deleted. The pad shows the number you type, and a computer keyboard works. Small masses show four figures (0.1005 g). The guide says what purity and "fill up to the mark" mean.
- **Substance list:** the form now stands in the name (anhydrous, free acid, trisodium), with 26 new rows for the forms that are usually on the bottle. You also find DTT by dithiothreitol. Triton X-100 is now 625 and ovalbumin 44,300 g/mol. If you weighed streptomycin sulfate, calcium pantothenate, oxalic acid, spermine or a nucleotide with this list, compare the number with your label.
- **Master mix:** the copied table now has stock, final concentration, notes, overage and any warning in its first line. Missing volumes, missing reactions and amounts under 1 µL are named. "Volume per reaction" is always the mix for one tube. 2.5 reactions are shown as 2.5. Presets say "10 mM each" and "with Mg²⁺", and the guide is corrected.
- **Duplicate** inside an open mix, culture, buffer, plate map or protocol opens the copy, so your next change no longer lands in the original. Items ticked in a folder are no longer ticked outside it.
- **Damaged items:** one damaged saved item is left out with a message, and the tool opens with all the others.
- **Medium / buffer:** while a row is unfinished, the solvent is left open and the row is named. The copied recipe has warnings, "Fill up to", what each amount is made from and your notes. New Fixed rows follow the final volume. Amounts under 1 µL or 1 mg are pointed out. 58.44 g is shown as 58.44 g. Presets say "anhydrous", "Miller" and that pH is not worked out. A change after mixing separates the layers again.
- **Unit converter and My equations:** small and large numbers keep all their figures, end zeros stay when you ask for figures (2.50), and halves round up. The molar mass asks for the form you weighed and points out kDa typed as g/mol. ppm, readings against differences, and absolute zero are stated exactly. "Copy the number only" is in the menu.
- **Restore** puts an item on Home when its folder is gone, in all tools. **Copied** is only said when the device has taken the text.
- **Calibration curve:** intervals stop at 0 ("up to"), and a line that is too flat says that it has no usable limits. Warnings go by the amount in the measured tube, also on falling curves and with a dilution. R² and words about the fit are left out where they mean nothing, and "Good" starts at 0.98. The typical error is divided by the degrees of freedom. Detection limits are only given without weighting. Exponentials work with years, blank-subtracted plates work with 1/y², and own formulas are searched up to the plateau. The shared summary has the signals and the warnings. A new curve starts empty.
- **RPM and RCF:** built-in rotors show their maximum speed and warn above it, name their bucket, and there is one for plates in the 250 mL rotor. A radius typed in mm is pointed out. The copy says exactly what the screen says.
- **Cell culture:** a split timer starts at the moment you tap and rings once (it was set twice), Snooze moves it, and deleting a line cancels its reminders. The Overview says "Time to split" when a split is overdue, and only split timers count there. "What to pipette" says when you do not have enough cells and names every vessel that is missing from the list. Using exactly all your cells is no longer refused. Splits show the real dilution for suspension cells. Your own values are not overwritten by a known line without a question. A count from before the newest passage is pointed out. "Other" vessels ask for their own volume and area.
- **Cell counter:** warnings are always in sight under the result. "Counts look good" needs at least two squares and 100 cells. Squares that are still at 0 are named, with a button to leave them out. Dead cells count in the checks, and below 30 cells the exact range is given instead of one ±. Normal blood is no longer called crowded.
- **Blood cell counter:** a value turns red by the exact chance, so 3 basophils in 100 are not a finding. A renamed counter loses its range. nRBC stop at the total too. Removing a counter that holds cells asks first. The copied table has the sample's name, the limit and "per 100 WBC". Tiny shares read <0.1%.
- **In all tools:** new items get the next free number, a message no longer swallows a tap, and squares and tiles work with Enter and Space.
- **Colony counter:** the last plate, its marks, volume and dilution are still there after the app was closed (on this device only, with "Remove this photo"). A new photo starts with fresh detection settings. Colonies cut by the ring count when their middle is inside. The note about the rim stays until the rim is done, and a plate that runs out of the photo is pointed out. Few colonies get the exact range by chance. CFU/mL has two figures, and the copy has the dilution and the volume.
- **Plate maps:** Master Mix and Medium / Buffer now take the wells and the volume along, not only the name. Typed amounts stay as typed, the same component in another spelling is added up once, wells without an amount are named, and a well that gets more than it can hold is pointed out. The dilution preview shows every step with its real column. A series with more than ten steps no longer repeats a colour.
- **Plate maps, pipetting:** the end says how many wells were skipped and takes you back to them, a quick second tap no longer marks the next well, an open note is kept, and Undo finds the right well after the order is changed. Pasting over filled wells asks first.
- **Tally counter:** a count such as 2.5 or 1×10^20 is refused with a reason instead of being rounded or taken.
- **Timers:** a finished timer says how long ago it ended. Reset all asks while one is running, the stopwatch takes the time at the tap, a renamed timer has its new name in the reminder, and 25 typed as hours is refused instead of becoming 2.
- **Notes:** Bold works. A table turned into a list keeps every cell, Backspace at the start of a line joins it with the line above, and Undo no longer closes its own bar.
- **Calendar:** lengths such as 7.5 min, 1 h 30 and 2 days are read as written. Extending an experiment names the one that now starts too early. Undo takes back only that change. Calendar files carry your own reminder and your notes. An experiment begins on the day of its first step, and repeated events keep their time when the clocks change.
- **Home and calendar** move on to the new day by themselves when left open over midnight.
- **Stock and freezer:** a message when something is finished, "80 of 162 shown" in a long search, and a box can no longer lose its name. Names such as =1+1 stay text in a CSV file.
- **Protocols:** long materials are shown in full. A link to something in the Bin says so.
- **Calculator:** exact forms such as √3/2 appear only when they are short and truly exact. The simple look shows ≈ for a cut number, Fix no longer shows 0.000 for a small number, and very small tail areas and limits are right. Base-N follows one 32-bit rule, so FFFFFFFF is −1. A calculation from History brings back its angle unit and the Ans it was made with.
- **Calculator, statistics:** a pasted 1,5 asks whether it is one number or two, two pasted columns are read as x and frequency, and a frequency without an x is named. The rule behind Q₁ and Q₃ is written below the results.
- **My equations:** √x+1 means √(x) + 1. A note explains that e is 2.718 and not an absorption coefficient. A locked value cannot be solved for, and an old target no longer stays behind unnoticed.
- **Amino acids:** a search for "charged" lists the five charged ones only.
- **Photo Measure:** an outline drawn with a finger keeps its corners. The arrows on the known length change its last digit. Changing the unit after the scale is set asks whether the unit was wrong or whether to convert. A colour that lies outside the crop says so.
- **PDF report:** the timer table of a run past midnight shows the date. The hint about dense cultures asks for a dilution series of your own reader.
- **Clean-up:** the calculator screens of earlier versions are gone. Old addresses open the present Molarity tool.
- **Sequence:** a primer with N, R, Y or another letter for several bases gets a Tm range, from the lowest to the highest it can be. Such letters stay in the sequence, so length and reading frame no longer shift. T and U together are pointed out.
- **Restriction sites:** small fragments have their own place on the predicted gel, a file with several sequences says that only the first is used, and ends that can never meet are no longer called "depends".
- **Ladders and Gel / Blot:** both ask you to check the bands below R² 0.98, show no R² for only two bands, and mark a size outside the ladder as extrapolated in the figure too.
- **qPCR:** wells marked Omit in the file are left out and counted. A sample or group without one of the reference genes is named. Names that differ only in capitals or spaces can be joined with one tap, in the plate reader too. A fold change beyond the axis is marked with an arrow and its number.
- **Growth curves:** a saved picture carries the names of the cultures, and the notes say what the ± leaves out.
- **Enzyme kinetics:** the limits of Km no longer go below 0, falling rates and a rate without substrate are pointed out, and the puromycin example has its right unit, counts per minute per minute.
- **Plate reader:** a mean below the blank is called that and gets no CV, opening a new file can be undone, old Excel files (.xls) open, and ELISA curves are sent to the Calibration curve tool.
- **Tables and graphs:** cells that are not numbers are counted, error bars stay inside the picture, and values that a log scale cannot show are mentioned. Repeated readings of an unknown are averaged, a name such as "Tube 1, rep 2" stays whole, and a p of 0.04996 is no longer written as 0.0500.
- **Files with several sheets:** opening an Excel file with more than one filled sheet now asks which one you need, and the table is named after it. Before, the first sheet was read without a word. Sample numbers shown in Excel as 00039 stay 00039.
- **Files from older Windows programs** keep µ, ° and ±. A first line "sep=;" sets the separator and is no longer a row, a space before a quoted cell is allowed, and a lone quotation mark no longer swallows the rest of the file.
- **Assistant:** a division by 0, a number that is too large, a dilution to a higher concentration, an amount of 0 or below, a dilution factor below 1 and 5%3 are now refused with the reason. It is told which table cells are not numbers and which of more than 20 sums it did not get. The chart line names the columns.
- **Statistics:** the same column cannot be compared with itself, and a paired test takes exactly two columns.
- **Protocol runs:** "Finish anyway" and "Stop and apply" do what they say when a timer is still running.
- **Blood cell counter and Counter** open a saved count that has no counters in it.
- **Sequence:** text without any letters is no longer read as one amino acid.
- **Growth curves:** a pasted first column without times is named at once.
- **Looks:** the app's appearance is now a choice, like a wallpaper. Ink is the design you know; Soft, Ink + Soft, Glass and Pop are new, and you can mix your own from five choices. Every button stays where it is in all of them. Settings, under Appearance.
- **Taskbar:** the wave you know, or a glass pill whose bubble follows your finger. Ask AI can sit in the middle.
- **Swipe** left or right on a main page to go to the next one, on a phone held upright. On tablets, computers and a phone on its side, tap the taskbar.
- **Smoother.** Swipes follow the finger without stalls or empty pages, quick swipes in a row included. The moving liquid in the taskbar no longer keeps the device busy while nothing happens.
- **Back right after a swipe** goes back from the page you see. It could have closed the app.
- **Switches and sliders** can be dragged, click once as they go over, and end with a small bounce.
- **First opening:** the amber runs down into the login page on a phone and to the side on a tablet, and from there into the bar.
- **Login page** on notebook paper, with its buttons in the liquid.
- **Fixed:** the Pipetting mode button on plate maps is visible again.
- **Every calculating tool checked** against outside references on thousands of made-up cases, and the faults found are fixed. If you used one of these before, work the number out again:
  - **Dilution, % w/v:** weights and volumes were 1,000 times too small when % w/v was mixed with other units or used for weighing.
  - **Calibration curve:** fits could be wrong, without a warning, when the amounts were in very small numbers such as moles per litre. Weighted fits, detection limits and better intervals are new.
  - **Ladders:** the size of an unknown band on agarose could be up to 30% off. It is now read between the two nearest ladder bands, as the gel labeller does.
  - **Growth curves:** noisy plate-reader data made cultures look up to a third faster than they were.
  - **Master mix:** the water now leaves room for the template you add to each tube.
  - **Medium and buffer:** set amounts in the presets (10 g of tryptone in LB, say) follow the final volume. New unit: % v/v.
  - **Cell culture:** the growth preview and the split timer now give the same time.
  - **Sequence:** the pI of very acidic proteins was stuck at 4.05. Palindromes get the right Tm.
- **Small numbers keep their figures** in every tool: 0.025 U/µL is no longer shown as 0.03.
- **Statistics:** Welch's ANOVA for groups that spread differently. Values that are all the same are reported as such.
- **Counts:** the cell counter and the colony counter show the counting error, and only warn about uneven squares when chance cannot explain them. Dead cells can be typed in too.
- **Own equations:** solving for a letter works for very small and very large numbers. 1/2x means 1/(2x) in every calculator.

## 2.13.0 (24 Dec 2026)

- **Alarms:** timers and alarms ring in full with the app closed or the phone locked, with Stop and Snooze on the notification. One place in Settings for sound, length and vibration.
- **More sounds:** four new ones made for BenchSide, any alarm tone already on your phone, and alarms can have a different sound from timers.
- **Type the time:** tap the wheel and type it, in timers, alarms, protocols and the calendar. An alarm shows how long until it rings, and picks the AM or PM that comes next.
- **One layout on every phone:** the same lines and spacing whatever the screen's size or shape.
- **Notebook paper and Tubi:** every page is squared paper with a red margin. Tubi, a tube with a face, keeps you company on Home and in the tools. How full he is shows your to-dos done or how far a protocol has got. You can switch him off in Settings.
- **The opening** runs down and becomes the bar at the bottom, which now keeps moving.
- **Text size and font:** four sizes and five fonts, in Settings under Appearance.
- **Tighter spacing on phones,** so more fits on a screen.
- **Paste a photo:** paste from the clipboard wherever a photo can be added. If you have just copied an image, BenchSide asks if you want to use it.
- **Home:** pause, resume, add a minute to or remove a running timer without opening it.
- **Back gesture:** works in every tool and menu of the Android app, one step at a time: the open menu, then the open item, then the tool, then Home. It also leaves Focus mode. During a protocol run it asks before leaving.
- **Save to this phone:** backups, tables, pictures and PDFs can be kept in a folder you pick. Before, the Android app could only share them.
- **Time format:** same as the phone, 12-hour or 24-hour, everywhere in the app.
- **Tablets and computers:** bigger tiles and cards that fill the screen, with three columns on wide monitors.
- **Greetings and notifications:** many more lines that fit the hour, the weekday, the season and the day. Holiday wishes, and a birthday wish if you tell the app the day. It stays on your device. Both can be turned off.
- **Notifications:** plain style, and an option to hide names.
- **Status bar** icons are visible in light and dark mode. New toggles throughout.
- **Updates** open a page on the website that shows what is new.
- **Fixed:** a short number in the freezer search no longer matches dates.
- **Fixed:** growth curves say so when the blank is above every reading, instead of showing an empty chart.
- Old Excel files (.xls) are read by the app itself, so one outside library is gone.

## 2.12.0 (23 Dec 2026)

- **New look:** white cards, bold outlines, big titles and a pool of liquid along the bottom, the same as the website. Dark mode is grey instead of black. Eight app colours, and the app icon follows the one you choose.
- **Experimental tools:** qPCR (ΔΔCt and measured efficiencies), growth curves, enzyme kinetics, restriction sites, plate reader files, reagent stock and a freezer map. Checked on random data against SciPy, Biopython and NumPy.
- **Protocols:** name your samples, start them a set time apart, and add photos and PDFs to steps. Imported protocols keep the original file. Every finished run is saved.
- **Reports:** the protocol, the run, photos, results and graphs in one PDF.
- **Sync** uses a visible BenchSide folder in your Google Drive, and now carries gels, photos and files. Google asks you to allow the folder once.
- **Account page:** sign out on every device, or delete the account.
- **Browser version** moved to [benchsideapp.github.io/app](https://benchsideapp.github.io/app/). The old address offers to bring your work along.
- **Assistant** answers faster, shows the answer as it is written, and recovers from a dropped connection.
- **Fixed:** decimal commas (0,045) in tables; calendar reminders after a restart; a double tap on Next skipping a step; the Next bar floating on tablets; buttons hidden behind the bottom bar.

## 2.11.0 (23 Dec 2026)

- **Opening animation** plays on every fresh launch, once the phone has cleared the app from memory, and never when the app comes back from the background. (In 2.10.0 it played only once a day.)
- **Tool tiles** on Home and the Tools page use the line icons from the page headers. The colour drawings stay on empty screens only.
- **Colony counter** finds the plate in the photo (`docs/js/colony.js`) and counts inside it, so the plate no longer has to fill a ring in the middle. The rim and the bench never count. If the edge of the plate is not a clear circle it falls back to the middle of the photo and says so. Tested on drawn plates with known counts; **check with real photos**.
- **AI settings:** Google Gemini and Groq need only a key, because the model is filled in. Each provider has a link to its key page. Changing the provider no longer carries the old key or model over. Google's error for a wrong key is explained. Groq says it cannot read photos.

## 2.10.0 (22 Dec 2026)

- **Sign in on first open:** a login page (Google or email, or skip) that sets up sync and the name in the greeting. An opening animation plays once a day, on a fresh start only.
- **New look:** a shaded drawing for every tool on the Tools page, Home and the empty screens (`docs/js/art.js`), one matching icon set for headers and menus (`docs/js/icons.js`), a new app icon, and a redesigned Assistant, Tables & graphs, Colony counter, Import, Sync, Search and Bin.
- **Tables & graphs:** a list of tables, then Table, Graph, Stats and Unknowns tabs. The statistics match SciPy on 300 random data sets. Fixed: the paired test's group table counted half-empty pairs.
- **Excel:** `.xlsx` files open offline at full precision (`docs/js/xlsx-read.js`).
- **RPM and RCF:** nine common rotors with radii checked against the maker's published figures, plus saved rotors.
- **Fixed:** two fingers no longer zoom the whole screen; the colony photo has its own pinch.

## 2.9.0 (22 Dec 2026)

- New tools: Gel / Blot labeller, Photo Measure, Calendar, scientific calculator, Notes, Counters, My equations, Unit converter, Calibration curve, and board versions of Amino acids, Codon wheel, Ladders, Periodic table and Sequence.
- 48 ladders, shared with Gel / Blot; 409 molar masses in one checked list (`tools/reagents`).
- Protocols link to any tool, the calendar links to protocols, and timers, alarms and calendar events send phone notifications.
- Tablet layouts, a safety net for saved data (`docs/js/safety.js`), page motion, new greetings.

## 2.8 (18 to 21 Dec 2026)

- One design for every tool: a single font, large controls for gloved hands, and the same path from a list to a page.
- Molarity: tap the letter you want to solve for; a searchable list of molar masses; decimal places and the working shown if you want them.
- Dilution with four modes in one tool, Master mix and Medium / buffer with moving figures, Protocols with a run mode and a timer per sample.
- Cell culture, cell and blood counters, plate maps, timers with a stopwatch and alarms, folders for saved items.

## 2.7 (17 Dec 2026)

- Named BenchSide, with the amber flask logo.
- Lighter vibration on taps, a sharper one on a long press, and none while scrolling.
- Light and dark themes, a Bin with undo, and AI settings that sync through your own Google Drive.
