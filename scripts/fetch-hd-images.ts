// Keep the Home Depot importer available at its original command.
process.argv.splice(2, 0, "home-depot");
void import("./import-retailer-images");
