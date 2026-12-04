// Saves every blank template PDF as an Illustrator (.ai) file beside it.
// Run in Illustrator: File > Scripts > Other Script..., pick this file,
// then choose the public/templates/blank folder when asked.
#target illustrator

(function () {
  var folder = Folder.selectDialog("Choose public/templates/blank");
  if (!folder) return;

  var pdfs = folder.getFiles("*.pdf");
  if (pdfs.length === 0) {
    alert("No PDF files found in " + folder.fsName);
    return;
  }

  var previousLevel = app.userInteractionLevel;
  app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;
  var saved = 0;
  var failed = [];

  for (var i = 0; i < pdfs.length; i++) {
    var pdf = pdfs[i];
    try {
      var doc = app.open(pdf);
      var options = new IllustratorSaveOptions();
      options.pdfCompatible = true;
      doc.saveAs(new File(pdf.fsName.replace(/\.pdf$/i, ".ai")), options);
      doc.close(SaveOptions.DONOTSAVECHANGES);
      saved++;
    } catch (e) {
      failed.push(pdf.name + ": " + e.message);
    }
  }

  app.userInteractionLevel = previousLevel;
  alert("Saved " + saved + " AI files." + (failed.length ? "\n\nFailed:\n" + failed.join("\n") : ""));
})();
