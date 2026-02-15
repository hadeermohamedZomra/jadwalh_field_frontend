import { useState } from 'react'
import { useIntl } from 'react-intl'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { TextBoxComponent } from '@syncfusion/ej2-react-inputs'
import { GridComponent, ColumnsDirective, ColumnDirective } from '@syncfusion/ej2-react-grids'
import { FiPlus, FiMoreVertical } from 'react-icons/fi'

interface TeamMember {
    id: string
    name: string
    role: string
    email: string
    lastLogin: string
}

export default function TeamManagementList() {
    const { formatMessage, locale } = useIntl()
    const [searchQuery, setSearchQuery] = useState('')
    const isRTL = locale === 'ar'

    // Sample data - replace with actual data from API
    const [teamMembers] = useState<TeamMember[]>([
        {
            id: '1',
            name: 'Mansour Ali',
            role: 'Account owner',
            email: 'Mansour Ali',
            lastLogin: 'Nov 14, 2025',
        },
        {
            id: '2',
            name: 'Mansour Ali',
            role: 'Project manager',
            email: 'Mansour Ali',
            lastLogin: 'Nov 14, 2025',
        },
    ])

    // Filter team members based on search query
    const filteredMembers = teamMembers.filter((member) =>
        member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const handleAddNew = () => {
        // TODO: Implement add new user functionality
        console.log('Add new user')
    }

    const handleMoreActions = (member: TeamMember) => {
        // TODO: Implement more actions menu
        console.log('More actions for:', member.name)
    }

    // Template functions for Grid columns
    const nameTemplate = (props: any) => {
        return (
            <div>
                <div className="font-medium text-gray-900">{props.name}</div>
                <div className="text-sm text-gray-500">{props.role}</div>
            </div>
        )
    }

    const moreTemplate = (props: any) => {
        return (
            <div className="flex items-center justify-center">
                <button
                    onClick={() => handleMoreActions(props)}
                    className="p-1 hover:bg-gray-100 rounded cursor-pointer"
                    aria-label="More actions"
                >
                    <FiMoreVertical size={18} className="text-gray-600" />
                </button>
            </div>
        )
    }

    return (
        <div className="w-full bg-white rounded-lg border-[0.5px] max-w-[630px] border-[#3C3C434A]">
            {/* Header Section */}
            <div className="px-6 py-6 border-b border-gray-200">
                <h2 className="text-lg font-medium text-[#111827] mb-2">
                    {formatMessage({ id: 'settings.teamManagement' })}
                </h2>
                <p className="text-sm text-[#374151]">
                    {formatMessage({ id: 'settings.teamManagementDescription' })}
                </p>
            </div>

            {/* Controls Section */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-4">
                <ButtonComponent
                    onClick={handleAddNew}
                    cssClass="e-primary"
                    style={{
                        backgroundColor: '#000000',
                        color: 'white',
                        borderRadius: '6px',
                        padding: '8px 16px',
                        fontSize: '14px',
                        fontWeight: '500',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                    }}
                >
                    <FiPlus size={16} />
                    {formatMessage({ id: 'settings.addNew' })}
                </ButtonComponent>

                <div>
                    <TextBoxComponent
                        placeholder={formatMessage({ id: 'settings.enterName' })}
                        value={searchQuery}
                        change={(e: any) => setSearchQuery(e.value || '')}
                        cssClass="e-outline"
                        style={{
                            width: '148px',
                            maxWidth: '148px',
                            paddingRight: !isRTL ? '0' : '12px',
                            paddingLeft: isRTL ? '0' : '12px',
                        }}
                    />
                </div>
            </div>

            {/* Grid Section */}
            <div className="p-6">
                <style>{`
          .team-management-grid .e-gridheader {
            height: 38px !important;
          }
          .team-management-grid .e-gridheader .e-headercelldiv {
            height: 38px !important;
            line-height: 38px !important;
            padding: 0 16px !important;
          }
          .team-management-grid .e-gridheader .e-headercelldiv .e-headertext {
            font-size: 12px !important;
            font-weight: 500 !important;
            color: #6B7280 !important;
          }
          .team-management-grid .e-gridheader .e-headercell {
            height: 38px !important;
            padding: 0 !important;
          }
          .team-management-grid .e-row {
            height: 52px !important;
          }
          .team-management-grid .e-row td {
            height: 52px !important;
            padding: 0 16px !important;
            vertical-align: middle !important;
          }
          .team-management-grid .e-row td div {
            font-size: 14px !important;
            font-weight: 400 !important;
            color: #374151 !important;
          }
          .team-management-grid .e-gridcontent {
            overflow-y: auto !important;
          }
        `}</style>
                <GridComponent
                    dataSource={filteredMembers}
                    allowPaging={true}
                    allowSorting={true}
                    height="auto"
                    cssClass="team-management-grid"
                >
                    <ColumnsDirective>
                        <ColumnDirective
                            field="name"
                            headerText={formatMessage({ id: 'settings.name' })}
                            width="188"
                            template={nameTemplate}
                        />
                        <ColumnDirective
                            field="email"
                            headerText={formatMessage({ id: 'settings.emailAddress' })}
                            width="188"
                        />
                        <ColumnDirective
                            field="lastLogin"
                            headerText={formatMessage({ id: 'settings.lastLogin' })}
                            width="188"
                        />
                        <ColumnDirective
                            headerText={formatMessage({ id: 'settings.more' })}
                            width="65"
                            textAlign="Center"
                            template={moreTemplate}
                        />
                    </ColumnsDirective>
                </GridComponent>
            </div>
        </div>
    )
}
