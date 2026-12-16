export interface Document { id: string; title: string; text: string; origin: string }

// Colección de ejemplo original para demostrar consultas con datos verificables.
export const examples: Document[] = [
  {
    id: 'horarios', title: 'Horarios y acceso', origin: 'Manual de Estación · colección de ejemplo',
    text: 'Estación es un espacio de estudio y trabajo compartido. Abre de lunes a viernes de 08:00 a 20:00 y los sábados de 09:00 a 14:00. Permanece cerrado los domingos. El acceso se registra en recepción con el número de reserva. Los visitantes deben estar acompañados por una persona con reserva activa.\n\nLa biblioteca silenciosa está en el segundo piso. En esa zona no se permiten llamadas ni reuniones. Las conversaciones y videollamadas se realizan en las cabinas de la planta baja. La última entrada se admite treinta minutos antes del cierre.'
  },
  {
    id: 'reservas', title: 'Reservas de salas', origin: 'Manual de Estación · colección de ejemplo',
    text: 'Las salas se reservan con hasta siete días de anticipación desde recepción. Cada reserva dura como máximo dos horas. Se permite una reserva activa por persona. La sala Norte tiene capacidad para seis personas y la sala Sur para cuatro.\n\nUna reserva se puede cancelar hasta dos horas antes del inicio sin penalización. Si faltan menos de dos horas, se registra una cancelación tardía. Después de tres cancelaciones tardías en un mes se suspende la opción de reservar durante siete días. Si el grupo no llega durante los primeros quince minutos, recepción libera la sala.'
  },
  {
    id: 'equipos', title: 'Préstamo de equipos', origin: 'Manual de Estación · colección de ejemplo',
    text: 'Recepción presta monitores, adaptadores HDMI y cargadores USB-C para usar dentro de Estación. El préstamo de equipos requiere una reserva activa y registrar el nombre del accesorio. Los equipos se devuelven el mismo día, quince minutos antes del cierre. No se permite retirar equipos del edificio.\n\nAntes de aceptar un equipo, la persona debe comprobar que funciona. Cualquier daño o falla se comunica de inmediato a recepción. No deben intentarse reparaciones ni instalar programas en los equipos del espacio.'
  },
  {
    id: 'red', title: 'Conexión y privacidad', origin: 'Manual de Estación · colección de ejemplo',
    text: 'La red de invitados se llama Estacion-Invitados. La contraseña se entrega en recepción y cambia cada lunes. No hay una contraseña permanente en este manual. La red permite navegación y videollamadas; no se permite compartir archivos mediante redes entre pares.\n\nCada persona es responsable de cerrar sus sesiones y retirar sus archivos al terminar. Los equipos compartidos eliminan los archivos de Descargas al reiniciarse. El personal nunca solicita contraseñas de correo ni códigos de autenticación.'
  },
  {
    id: 'convivencia', title: 'Convivencia y objetos', origin: 'Manual de Estación · colección de ejemplo',
    text: 'Se puede consumir agua en botellas cerradas en todas las mesas. Los alimentos se consumen únicamente en la cafetería. Al terminar, cada persona limpia la mesa y devuelve la silla a su lugar. No se permite fumar dentro del edificio.\n\nLos objetos perdidos se entregan en recepción. Se conservan durante treinta días. Para recuperar un objeto es necesario describirlo y acreditar que pertenece a la persona. Los objetos que contienen documentos de identidad se conservan durante noventa días.'
  },
  {
    id: 'accesibilidad', title: 'Accesibilidad y asistencia', origin: 'Manual de Estación · colección de ejemplo',
    text: 'La entrada principal tiene una rampa y puertas de apertura asistida. El ascensor comunica la planta baja con la biblioteca del segundo piso. Hay un baño accesible junto a recepción.\n\nPara solicitar una mesa regulable en altura se avisa a recepción al realizar la reserva. La asistencia de acceso no requiere pago adicional. En caso de evacuación se sigue la señalización y se utiliza la salida del patio; no se usa el ascensor.'
  }
];
