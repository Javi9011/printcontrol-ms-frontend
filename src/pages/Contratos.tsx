import { useState } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import {
  FileText,
  Search,
  Calendar,
  Printer,
  Trash2,
} from 'lucide-react'

import { contratosService, clientesService } from '../api'

import {
  Card,
  Badge,
  Loading,
  Empty,
  SectionHeader,
  Button,
  Input,
  Select,
  Textarea,
} from '../components/ui'

import dayjs from 'dayjs'
import type { Cliente } from '../types'

import { useNotification } from '../context/NotificationContext'
import { useAuth } from '../context/AuthContext'


export default function Contratos() {

  // ============================================================
  // ESTADOS
  // ============================================================

  const [search, setSearch] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [mostrarModal, setMostrarModal] = useState(false)

  const [form, setForm] = useState({
    cliente: '',
    numero_contrato: '',
    fecha_inicio: '',
    fecha_fin: '',
    estado: 'ACTIVO',
    periodo_facturacion: 'MENSUAL',
    precio_base: '0',
    precio_copia_excedente: '0',
    incluye_mantenimiento: true,
    incluye_toner: true,
    referencia_documento: '',
    notas: '',
  })

  const [errorFormulario, setErrorFormulario] = useState('')

  // ============================================================
  // CONTEXTO Y PERMISOS
  // ============================================================

  const queryClient = useQueryClient()

  const { notifySuccess, notifyError } = useNotification()

  const { user } = useAuth()

  const esAdministrador = user?.rol === 'ADMINISTRADOR'

  // ============================================================
  // CONSULTAR CONTRATOS
  // ============================================================

  const { data, isLoading } = useQuery({
    queryKey: ['contratos'],
    queryFn: contratosService.listar,
  })

  // ============================================================
  // CONSULTAR CLIENTES
  // ============================================================

  const {
    data: clientesData,
    isLoading: cargandoClientes,
  } = useQuery({
    queryKey: ['clientes'],
    queryFn: clientesService.listar,
  })

  const clientes = clientesData?.results ?? []

  // ============================================================
  // ACTUALIZAR CAMPOS DEL FORMULARIO
  // ============================================================

  const actualizarCampo = (
    campo: string,
    valor: string | boolean
  ) => {
    setForm((prev) => ({
      ...prev,
      [campo]: valor,
    }))
  }

  // ============================================================
  // CREAR CONTRATO
  // ============================================================

  const crearContratoMutation = useMutation({

    mutationFn: () => contratosService.crear({

      cliente: Number(form.cliente),
      numero_contrato: form.numero_contrato,
      fecha_inicio: form.fecha_inicio,
      fecha_fin: form.fecha_fin,

      estado: form.estado as
        | 'ACTIVO'
        | 'VENCIDO'
        | 'CANCELADO'
        | 'RENOVACION',

      periodo_facturacion: form.periodo_facturacion as
        | 'MENSUAL'
        | 'TRIMESTRAL'
        | 'ANUAL',

      precio_base: form.precio_base,
      precio_copia_excedente: form.precio_copia_excedente,

      incluye_mantenimiento: form.incluye_mantenimiento,
      incluye_toner: form.incluye_toner,

      referencia_documento: form.referencia_documento,
      notas: form.notas,

    }),

    onSuccess: () => {

      queryClient.invalidateQueries({
        queryKey: ['contratos'],
      })

      notifySuccess('Contrato creado correctamente.')

      setMostrarModal(false)
      setErrorFormulario('')

      setForm({
        cliente: '',
        numero_contrato: '',
        fecha_inicio: '',
        fecha_fin: '',
        estado: 'ACTIVO',
        periodo_facturacion: 'MENSUAL',
        precio_base: '0',
        precio_copia_excedente: '0',
        incluye_mantenimiento: true,
        incluye_toner: true,
        referencia_documento: '',
        notas: '',
      })
    },

    onError: (error: any) => {

      const datos = error.response?.data

      let mensaje = 'No fue posible crear el contrato.'

      if (datos && typeof datos === 'object') {

        mensaje = Object.entries(datos)
          .map(([campo, valor]) =>
            `${campo}: ${
              Array.isArray(valor)
                ? valor.join(', ')
                : String(valor)
            }`
          )
          .join(' | ') || mensaje
      }

      setErrorFormulario(mensaje)

      notifyError(`Error al crear el contrato: ${mensaje}`)
    },

  })

  // ============================================================
  // ELIMINAR CONTRATO
  // ============================================================

  const eliminarContratoMutation = useMutation({

    mutationFn: (id: number) => contratosService.eliminar(id),

    onSuccess: () => {

      queryClient.invalidateQueries({
        queryKey: ['contratos'],
      })

      notifySuccess('Contrato eliminado correctamente.')
    },

    onError: (error: any) => {

      const mensaje =
        error.response?.data?.detail ||
        'No fue posible eliminar el contrato.'

      notifyError(mensaje)
    },

  })

  // ============================================================
  // CONFIRMAR ELIMINACIÓN
  // ============================================================

  const confirmarEliminacion = (
    id: number,
    numeroContrato: string
  ) => {

    const confirmar = window.confirm(
      `¿Estás seguro de que deseas eliminar definitivamente el contrato ${numeroContrato}?\n\nEsta acción no se puede deshacer.`
    )

    if (!confirmar) return

    eliminarContratoMutation.mutate(id)
  }

  // ============================================================
  // FILTRAR CONTRATOS
  // ============================================================

  const contratos = (data?.results ?? []).filter(c =>

    (
      !search ||
      c.numero_contrato.toLowerCase().includes(search.toLowerCase()) ||
      c.cliente_nombre.toLowerCase().includes(search.toLowerCase())
    ) &&

    (
      !filtroEstado ||
      c.estado === filtroEstado
    )

  )

  // ============================================================
  // ESTADOS VISUALES
  // ============================================================

  const estadoBadge = (
    estado: string,
    vigente: boolean
  ) => {

    if (estado === 'ACTIVO' && vigente)
      return <Badge variant="success">Vigente</Badge>

    if (estado === 'ACTIVO' && !vigente)
      return <Badge variant="danger">Vencido</Badge>

    if (estado === 'VENCIDO')
      return <Badge variant="danger">Vencido</Badge>

    if (estado === 'CANCELADO')
      return <Badge variant="gray">Cancelado</Badge>

    return <Badge variant="warning">Renovación</Badge>
  }

  // ============================================================
  // DÍAS RESTANTES
  // ============================================================

  const diasRestantes = (fechaFin: string) => {

    const dias = dayjs(fechaFin).diff(dayjs(), 'day')

    if (dias < 0) {
      return (
        <span className="text-red-500 text-xs font-medium">
          Vencido hace {Math.abs(dias)}d
        </span>
      )
    }

    if (dias <= 30) {
      return (
        <span className="text-yellow-600 text-xs font-medium">
          Vence en {dias}d
        </span>
      )
    }

    return (
      <span className="text-green-600 text-xs">
        Vence en {dias}d
      </span>
    )
  }

  // ============================================================
  // INTERFAZ
  // ============================================================

  return (

    <div className="p-6 max-w-5xl mx-auto">

      <SectionHeader
        title="Contratos"
        action={
          <Button
            variant="primary"
            onClick={() => setMostrarModal(true)}
          >
            <FileText size={14} />
            Nuevo contrato
          </Button>
        }
      />

      {/* ================================================== */}
      {/* BUSCADOR Y FILTROS */}
      {/* ================================================== */}

      <div className="flex gap-3 mb-4 flex-wrap">

        <div className="relative flex-1 min-w-48">

          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Buscar por número o cliente..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

        </div>

        <select
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none bg-white"
          value={filtroEstado}
          onChange={e => setFiltroEstado(e.target.value)}
        >

          <option value="">Todos los estados</option>
          <option value="ACTIVO">Activo</option>
          <option value="VENCIDO">Vencido</option>
          <option value="CANCELADO">Cancelado</option>

        </select>

      </div>

      {/* ================================================== */}
      {/* LISTADO DE CONTRATOS */}
      {/* ================================================== */}

      {isLoading ? (

        <Loading />

      ) : contratos.length === 0 ? (

        <Empty
          icon={FileText}
          title="No hay contratos registrados"
        />

      ) : (

        <div className="flex flex-col gap-3">

          {contratos.map(c => (

            <Card
              key={c.id}
              className="p-4"
            >

              {/* CABECERA */}

              <div className="flex items-start justify-between gap-3 flex-wrap">

                <div>

                  <div className="flex items-center gap-2">

                    <p className="font-semibold text-sm text-gray-900">
                      {c.numero_contrato}
                    </p>

                    {estadoBadge(c.estado, c.esta_vigente)}

                  </div>

                  <p className="text-xs text-gray-500 mt-0.5">
                    {c.cliente_nombre}
                  </p>

                </div>

                <div className="text-right">

                  <p className="text-sm font-semibold text-gray-800">
                    ${Number(c.precio_base).toLocaleString()}
                  </p>

                  <p className="text-xs text-gray-400">
                    {c.periodo_facturacion_display}
                  </p>

                </div>

              </div>

              {/* INFORMACIÓN DEL CONTRATO */}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-xs">

                <div className="flex items-center gap-1.5 text-gray-500">

                  <Calendar size={11} />

                  Inicio: {dayjs(c.fecha_inicio).format('DD/MM/YYYY')}

                </div>

                <div className="flex items-center gap-1.5 text-gray-500">

                  <Calendar size={11} />

                  Fin: {dayjs(c.fecha_fin).format('DD/MM/YYYY')}

                </div>

                <div>
                  {diasRestantes(c.fecha_fin)}
                </div>

                <div className="flex items-center gap-1.5 text-gray-500">

                  <Printer size={11} />

                  {c.total_equipos} equipo(s)

                </div>

              </div>

              {/* SERVICIOS INCLUIDOS */}

              <div className="flex gap-2 mt-2 flex-wrap">

                {c.incluye_mantenimiento && (
                  <Badge variant="info">
                    Incluye mantenimiento
                  </Badge>
                )}

                {c.incluye_toner && (
                  <Badge variant="info">
                    Incluye tóner
                  </Badge>
                )}

              </div>

              {/* EQUIPOS ARRENDADOS */}

              {c.arrendamientos.length > 0 && (

                <div className="mt-3 pt-3 border-t">

                  <p className="text-xs font-medium text-gray-500 mb-2">
                    Equipos arrendados
                  </p>

                  <div className="flex flex-col gap-1">

                    {c.arrendamientos.map(a => (

                      <div
                        key={a.id}
                        className="flex items-center justify-between text-xs text-gray-600 bg-gray-50 px-2 py-1 rounded"
                      >

                        <span>
                          {a.equipo_nombre} — {a.equipo_serial}
                        </span>

                        <span className="text-gray-400">
                          {a.cuota_mensual_ciclos.toLocaleString()} ciclos/mes
                        </span>

                      </div>

                    ))}

                  </div>

                </div>

              )}

              {/* ACCIONES DEL CONTRATO */}

              {esAdministrador && (

                <div className="flex justify-end mt-4 pt-3 border-t">

                  <Button
                    variant="secondary"
                    onClick={() => confirmarEliminacion(
                      c.id,
                      c.numero_contrato
                    )}
                    disabled={eliminarContratoMutation.isPending}
                  >

                    <Trash2 size={14} />

                    {eliminarContratoMutation.isPending
                      ? 'Procesando...'
                      : 'Eliminar'}

                  </Button>

                </div>

              )}

            </Card>

          ))}

        </div>

      )}

      {/* ================================================== */}
      {/* MODAL NUEVO CONTRATO */}
      {/* ================================================== */}

      {mostrarModal && (

        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">

          <div className="bg-white rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">

            <div className="p-6 border-b">

              <h2 className="text-lg font-semibold text-gray-900">
                Nuevo contrato
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Registra un contrato asociado a un cliente existente.
              </p>

            </div>

            <div className="p-6 flex flex-col gap-4">

              {errorFormulario && (

                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
                  {errorFormulario}
                </div>

              )}

              <h3 className="text-sm font-semibold text-gray-700">
                1. Datos generales
              </h3>

              <Select
                label="Cliente *"
                value={form.cliente}
                onChange={e => actualizarCampo('cliente', e.target.value)}
                disabled={cargandoClientes}
              >

                <option value="">
                  {cargandoClientes
                    ? 'Cargando clientes...'
                    : 'Seleccionar cliente'}
                </option>

                {clientes.map((cliente: Cliente) => (

                  <option
                    key={cliente.id}
                    value={cliente.id}
                  >
                    {cliente.nombre}
                  </option>

                ))}

              </Select>

              <Input
                label="Número de contrato *"
                placeholder="Ej. PC-2026-001"
                value={form.numero_contrato}
                onChange={e =>
                  actualizarCampo('numero_contrato', e.target.value)
                }
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                <Input
                  label="Fecha de inicio *"
                  type="date"
                  value={form.fecha_inicio}
                  onChange={e =>
                    actualizarCampo('fecha_inicio', e.target.value)
                  }
                />

                <Input
                  label="Fecha de finalización *"
                  type="date"
                  value={form.fecha_fin}
                  min={form.fecha_inicio || undefined}
                  onChange={e =>
                    actualizarCampo('fecha_fin', e.target.value)
                  }
                />

              </div>

              {/* CONDICIONES ECONÓMICAS */}

              <div className="border-t pt-4 mt-2">

                <h3 className="text-sm font-semibold text-gray-700 mb-4">
                  2. Condiciones económicas
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <Input
                    label="Precio base *"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.precio_base}
                    onChange={e =>
                      actualizarCampo('precio_base', e.target.value)
                    }
                  />

                  <Input
                    label="Precio por copia excedente"
                    type="number"
                    min="0"
                    step="0.0001"
                    value={form.precio_copia_excedente}
                    onChange={e =>
                      actualizarCampo('precio_copia_excedente', e.target.value)
                    }
                  />

                  <Select
                    label="Periodo de facturación *"
                    value={form.periodo_facturacion}
                    onChange={e =>
                      actualizarCampo('periodo_facturacion', e.target.value)
                    }
                  >

                    <option value="MENSUAL">Mensual</option>
                    <option value="TRIMESTRAL">Trimestral</option>
                    <option value="ANUAL">Anual</option>

                  </Select>

                </div>

              </div>

              {/* SERVICIOS INCLUIDOS */}

              <div className="border-t pt-4 mt-2 flex flex-col gap-3">

                <h3 className="text-sm font-semibold text-gray-700">
                  3. Servicios incluidos
                </h3>

                <label className="flex items-center gap-2 text-sm text-gray-700">

                  <input
                    type="checkbox"
                    checked={form.incluye_mantenimiento}
                    onChange={e =>
                      actualizarCampo(
                        'incluye_mantenimiento',
                        e.target.checked
                      )
                    }
                  />

                  Incluye mantenimiento

                </label>

                <label className="flex items-center gap-2 text-sm text-gray-700">

                  <input
                    type="checkbox"
                    checked={form.incluye_toner}
                    onChange={e =>
                      actualizarCampo(
                        'incluye_toner',
                        e.target.checked
                      )
                    }
                  />

                  Incluye tóner

                </label>

              </div>

              {/* INFORMACIÓN ADICIONAL */}

              <div className="border-t pt-4 mt-2 flex flex-col gap-4">

                <h3 className="text-sm font-semibold text-gray-700">
                  4. Información adicional
                </h3>

                <Input
                  label="Referencia del documento"
                  placeholder="Ej. DOC-PC-2026-001"
                  value={form.referencia_documento}
                  onChange={e =>
                    actualizarCampo(
                      'referencia_documento',
                      e.target.value
                    )
                  }
                />

                <Textarea
                  label="Notas"
                  placeholder="Observaciones adicionales sobre el contrato..."
                  value={form.notas}
                  onChange={e =>
                    actualizarCampo('notas', e.target.value)
                  }
                />

              </div>

              {/* BOTONES */}

              <div className="flex justify-end gap-2 pt-4 border-t">

                <Button
                  variant="secondary"
                  onClick={() => setMostrarModal(false)}
                >
                  Cancelar
                </Button>

                <Button
                  variant="primary"
                  onClick={() => crearContratoMutation.mutate()}
                  disabled={
                    crearContratoMutation.isPending ||
                    cargandoClientes
                  }
                >

                  {crearContratoMutation.isPending
                    ? 'Guardando...'
                    : 'Guardar contrato'}

                </Button>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>
  )
}
