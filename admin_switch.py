import sys
import json
import os

DATASETS_FILE = "datasets.json"
ACTIVE_FILE = "active_dataset.txt"


def load_datasets():
    if not os.path.exists(DATASETS_FILE):
        raise RuntimeError("datasets.json not found.")

    with open(DATASETS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def list_datasets(datasets):
    print("\nAvailable datasets:")
    for name, data in datasets.items():
        print(f" - {name}  ({data['vector_store_id']})")
    print()


def switch_dataset(dataset_name):
    datasets = load_datasets()

    if dataset_name not in datasets:
        print(f"❌ Dataset '{dataset_name}' not found.")
        list_datasets(datasets)
        return

    with open(ACTIVE_FILE, "w", encoding="utf-8") as f:
        f.write(dataset_name)

    print(f"✅ Active dataset switched to: {dataset_name}")
    print(f"Vector Store ID: {datasets[dataset_name]['vector_store_id']}")


def show_current():
    if not os.path.exists(ACTIVE_FILE):
        print("No active dataset set.")
        return

    with open(ACTIVE_FILE, "r", encoding="utf-8") as f:
        current = f.read().strip()

    print(f"\nCurrent active dataset: {current}\n")


if __name__ == "__main__":
    if len(sys.argv) == 1:
        print("Usage:")
        print("  python admin_switch.py list")
        print("  python admin_switch.py show")
        print("  python admin_switch.py <dataset_name>")
        sys.exit()

    command = sys.argv[1]

    if command == "list":
        list_datasets(load_datasets())
    elif command == "show":
        show_current()
    else:
        switch_dataset(command)
