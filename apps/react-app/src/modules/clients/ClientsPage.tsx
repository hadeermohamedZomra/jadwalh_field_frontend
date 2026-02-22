import { useState, useMemo } from "react";
import { useIntl } from "react-intl";
import { FiPlus } from "react-icons/fi";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { ClientsFilterToolbar } from "./components/cardList/ClientsFilterToolbar";
import { ClientsStatsRow } from "./components/cardList/ClientsStatsRow";
import { ClientCard } from "./components/cardList/ClientCard";
import type { Client, ClientsFilters } from "./types";
import { useNavigate } from "react-router-dom";

const MOCK_CLIENTS: Client[] = [
  {
    id: "1",
    name: "Alice Johnson",
    subtitle: "Sales holdings",
    status: "lead",
    lastActiveAt: "2024-05-01",
    lastActivityLabel: "1 Minute ago",
    addressCount: 3,
  },
  {
    id: "2",
    name: "Bob Smith",
    subtitle: "Property management",
    status: "client",
    lastActiveAt: "2024-05-02",
    lastActivityLabel: "2 Hours ago",
    addressCount: 1,
  },
  {
    id: "3",
    name: "Carol Williams",
    subtitle: "Retail",
    status: "archived",
    lastActiveAt: "2024-04-15",
    lastActivityLabel: "2 Weeks ago",
    addressCount: 2,
  },
  {
    id: "4",
    name: "David Brown",
    subtitle: "Construction",
    status: "lead",
    lastActiveAt: "2024-05-03",
    lastActivityLabel: "5 Minutes ago",
    addressCount: 4,
  },
  {
    id: "5",
    name: "Eve Davis",
    subtitle: "Landscaping",
    status: "client",
    lastActiveAt: "2024-05-01",
    lastActivityLabel: "1 Day ago",
    addressCount: 1,
  },
  {
    id: "6",
    name: "Frank Miller",
    subtitle: "Maintenance",
    status: "client",
    lastActiveAt: "2024-04-28",
    lastActivityLabel: "3 Days ago",
    addressCount: 2,
  },
];

export function ClientsPage() {
  const intl = useIntl()
  const navigate = useNavigate()
  const [filters, setFilters] = useState<ClientsFilters>({})
  const [clients] = useState<Client[]>(MOCK_CLIENTS)

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      if (filters.search?.trim()) {
        const q = filters.search.toLowerCase();
        if (
          !c.name.toLowerCase().includes(q) &&
          !c.subtitle?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (filters.status) {
        if (c.status !== filters.status) return false;
      }
      return true;
    });
  }, [clients, filters.search, filters.status]);

  const handleNewClient = () => {
    navigate('/clients/new')
  }

  const handleClientClick = (client: Client) => {
    navigate(`/clients/${client.id}/edit`)
  }

  return (
    <div className="relative flex flex-col gap-6 min-h-0 isolate">
      {/* Page header */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-900">
          {intl.formatMessage({ id: "clients.title" })}
        </h1>
        <ButtonComponent
          onClick={handleNewClient}
          cssClass="e-primary"
          style={{
            backgroundColor: "#000000",
            color: "white",
            borderRadius: "8px",
            padding: "8px 16px",
            fontSize: "14px",
            fontWeight: "500",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            outline: "none",
            border: "none",
            boxShadow: "none",
          }}
        >
          <FiPlus size={16} />
          {intl.formatMessage({ id: "clients.newClient" })}
        </ButtonComponent>
      </div>

      {/* Stats row */}
      <ClientsStatsRow
        newLeadsCount={244}
        newClientsCount={21}
        totalNewClientsCount={43}
        newLeadsChange="+2%"
        newClientsChange="+2%"
        totalNewClientsChange="+2%"
      />

      {/* Filter toolbar */}
      <div className="relative">
        <ClientsFilterToolbar
          totalCount={filteredClients.length}
          dateValue={filters.date ?? ""}
          statusValue={filters.status ?? ""}
          searchValue={filters.search ?? ""}
          onDateChange={(value) => setFilters((f) => ({ ...f, date: value }))}
          onStatusChange={(value) =>
            setFilters((f) => ({ ...f, status: value }))
          }
          onSearchChange={(value) =>
            setFilters((f) => ({ ...f, search: value }))
          }
        />
      </div>

      {/* Client cards */}
      <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
        {filteredClients.map((client) => (
          <ClientCard
            key={client.id}
            client={client}
            onClick={handleClientClick}
          />
        ))}
      </div>
    </div>
  );
}
