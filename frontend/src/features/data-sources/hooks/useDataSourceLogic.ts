import { useState, useMemo } from "react";

export interface DataSourceConnection {
  source: string;
  role: string[];
  status: "online" | "offline";
}

export interface DataSource {
  id: string;
  icon: React.ReactNode;
  name: string;
  description: string;
  connections: DataSourceConnection[];
  showImportCSV: boolean;
}

export function useDataSourceLogic(initialDataSources: DataSource[]) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredDataSources = useMemo(() => {
    return initialDataSources.filter((ds) =>
      ds.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [initialDataSources, searchQuery]);

  const handleEdit = (source: string) => {
    console.log("Edit:", source);
  };

  const handleImportCSV = (source: string) => {
    console.log("Import CSV:", source);
  };

  const handleConnected = () => {
    console.log("Connected clicked");
  };

  return {
    searchQuery,
    setSearchQuery,
    filteredDataSources,
    handleEdit,
    handleImportCSV,
    handleConnected,
  };
}
