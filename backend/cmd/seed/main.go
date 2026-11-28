package main

import (
	"flag"
	"fmt"
	"log"

	"github.com/Project-TETI/AgriSense/backend/internal/catalogseed"
	"github.com/Project-TETI/AgriSense/backend/internal/config"
	"github.com/joho/godotenv"
)

func main() {
	dir := flag.String("dir", "data/catalog", "directory containing catalog JSON files")
	update := flag.Bool("update", false, "update existing catalog entries in place without changing IDs")
	flag.Parse()
	plants, err := catalogseed.Load(*dir)
	if err != nil {
		log.Fatal(err)
	}
	_ = godotenv.Load()
	db, err := config.InitDB()
	if err != nil {
		log.Fatal("database initialization failed")
	}
	sqlDB, err := db.DB()
	if err != nil {
		log.Fatal("database connection unavailable")
	}
	defer sqlDB.Close()
	counts, err := catalogseed.ApplyWithOptions(db, plants, catalogseed.Options{UpdateExisting: *update})
	if err != nil {
		log.Fatal("catalog seed failed; transaction rolled back")
	}
	fmt.Printf("Plants: %d created, %d updated, %d skipped; diseases: %d created, %d updated, %d skipped\n",
		counts.PlantsCreated, counts.PlantsUpdated, counts.PlantsSkipped,
		counts.DiseasesCreated, counts.DiseasesUpdated, counts.DiseasesSkipped)
}
